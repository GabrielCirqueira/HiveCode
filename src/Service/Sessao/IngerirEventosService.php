<?php

declare(strict_types=1);

namespace App\Service\Sessao;

use App\Entity\Dispositivo;
use App\Entity\EventoDeSessao;
use App\Entity\SessaoRemota;
use App\Enum\OrigemDaSessao;
use App\Enum\TipoEventoAuditoria;
use App\Exception\Sessao\SessaoException;
use App\Repository\EventoDeSessaoRepository;
use App\Repository\SessaoRemotaRepository;
use App\Service\Conta\RegistrarAuditoriaService;
use App\Service\Relatorio\CriarRelatorioService;

/**
 * @phpstan-type RegistroNovo array{
 *     sequencia: int,
 *     instante: \DateTimeImmutable,
 *     tipo: string,
 *     dados: array<string, mixed>,
 *     registro: array<string, mixed>
 * }
 */
final class IngerirEventosService
{
    private const int LIMITE_DE_REGISTROS = 500;
    private const int LIMITE_DE_BYTES = 2_097_152;
    private const int QUOTA_POR_USUARIO = 524_288_000;

    public function __construct(
        private readonly SessaoRemotaRepository $sessoes,
        private readonly EventoDeSessaoRepository $eventos,
        private readonly ValidarFormatoDoRegistroService $validador,
        private readonly VarrerSegredosDoRegistroService $redator,
        private readonly RegistrarAuditoriaService $auditoria,
        private readonly CriarRelatorioService $relatorios,
    ) {
    }

    /**
     * @return array{aceitos: int, ultimaSequencia: int}
     */
    public function executar(
        Dispositivo $dispositivo,
        string $idLocal,
        string $corpo,
        ?string $codificacao,
        string $ip,
    ): array {
        $this->exigirIdLocal($idLocal);
        $lista = $this->abrirLote($corpo, $codificacao);
        $sessao = $this->obterSessao($dispositivo, $idLocal);
        $novos = $this->selecionarNovos($sessao, $lista);
        $this->exigirQuota($dispositivo, $novos);
        $segredos = $this->persistir($sessao, $novos);
        $this->auditarSegredos($dispositivo, $ip, $segredos);
        $this->sessoes->flush();
        if ($sessao->origem()->isRelatorio()) {
            $this->relatorios->executar($sessao);
        }

        return [
            'aceitos' => count($novos),
            'ultimaSequencia' => $this->eventos->ultimaSequencia($sessao),
        ];
    }

    private function exigirIdLocal(string $idLocal): void
    {
        if (1 !== preg_match('/^[A-Za-z0-9_-]{1,80}$/', $idLocal)) {
            throw SessaoException::idLocalInvalido();
        }
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function abrirLote(string $corpo, ?string $codificacao): array
    {
        $texto = $this->descompactar($corpo, $codificacao);
        if (strlen($texto) > self::LIMITE_DE_BYTES) {
            throw SessaoException::loteGrandeDemais(self::LIMITE_DE_REGISTROS);
        }
        try {
            $decodificado = json_decode($texto, true, 512, JSON_THROW_ON_ERROR);
        } catch (\JsonException) {
            throw SessaoException::jsonInvalido();
        }
        if (!is_array($decodificado) || !array_is_list($decodificado) || [] === $decodificado) {
            throw SessaoException::loteVazio();
        }
        if (count($decodificado) > self::LIMITE_DE_REGISTROS) {
            throw SessaoException::loteGrandeDemais(self::LIMITE_DE_REGISTROS);
        }

        /** @var list<array<string, mixed>> $decodificado */
        return $decodificado;
    }

    private function descompactar(string $corpo, ?string $codificacao): string
    {
        if (null === $codificacao || 'gzip' !== strtolower(trim($codificacao))) {
            return $corpo;
        }
        $aberto = gzdecode($corpo);
        if (!is_string($aberto)) {
            throw SessaoException::gzipInvalido();
        }

        return $aberto;
    }

    private function obterSessao(Dispositivo $dispositivo, string $idLocal): SessaoRemota
    {
        $existente = $this->sessoes->buscarPorDispositivoEIdLocal($dispositivo, $idLocal);
        if (null !== $existente) {
            return $existente;
        }
        $sessao = new SessaoRemota($dispositivo, $idLocal, OrigemDaSessao::SINCRONIZADA);
        $this->sessoes->salvar($sessao);

        return $sessao;
    }

    /**
     * @param list<array<string, mixed>> $lista
     *
     * @return list<RegistroNovo>
     */
    private function selecionarNovos(SessaoRemota $sessao, array $lista): array
    {
        $validos = $this->validarLista($lista);
        $ultima = $this->eventos->ultimaSequencia($sessao);
        $novos = array_values(array_filter(
            $validos,
            static fn (array $item): bool => $item['sequencia'] > $ultima,
        ));
        $esperado = $ultima + 1;
        foreach ($novos as $item) {
            if ($item['sequencia'] !== $esperado) {
                throw SessaoException::foraDeOrdem($esperado);
            }
            ++$esperado;
        }

        return $novos;
    }

    /**
     * @param list<array<string, mixed>> $lista
     *
     * @return list<RegistroNovo>
     */
    private function validarLista(array $lista): array
    {
        $vistos = [];
        $validos = [];
        foreach ($lista as $bruto) {
            if (!is_array($bruto)) {
                throw SessaoException::jsonInvalido();
            }
            /** @var array<string, mixed> $bruto */
            $validado = $this->validador->executar($bruto);
            if (isset($vistos[$validado['sequencia']])) {
                throw SessaoException::registroInvalido($validado['sequencia']);
            }
            $vistos[$validado['sequencia']] = true;
            $validos[] = $validado + ['registro' => $bruto];
        }
        usort($validos, static fn (array $a, array $b): int => $a['sequencia'] <=> $b['sequencia']);

        return $validos;
    }

    /**
     * @param list<RegistroNovo> $novos
     */
    private function exigirQuota(Dispositivo $dispositivo, array $novos): void
    {
        $entrada = 0;
        foreach ($novos as $item) {
            $entrada += strlen((string) json_encode($item['registro']));
        }
        $usado = $this->sessoes->somarBytesPorUsuario($dispositivo->usuario());
        if ($usado + $entrada > self::QUOTA_POR_USUARIO) {
            throw SessaoException::quotaExcedida();
        }
    }

    /**
     * @param list<RegistroNovo> $novos
     */
    private function persistir(SessaoRemota $sessao, array $novos): int
    {
        $segredos = 0;
        foreach ($novos as $item) {
            $varrido = $this->redator->executar($item['registro']);
            $segredos += $varrido['segredosOcultados'];
            $registro = $varrido['registro'];
            $dados = is_array($registro['dados'] ?? null) ? $registro['dados'] : $item['dados'];
            /** @var array<string, mixed> $dados */
            $bytes = strlen((string) json_encode($registro));
            $this->eventos->salvar(new EventoDeSessao(
                $sessao,
                $item['sequencia'],
                $item['instante'],
                $item['tipo'],
                $dados,
                $bytes,
            ));
            $sessao->incorporarEvento($item['tipo'], $dados, $bytes);
            $this->absorverProjeto($sessao, $item['tipo'], $dados);
        }

        return $segredos;
    }

    /**
     * @param array<string, mixed> $dados
     */
    private function absorverProjeto(SessaoRemota $sessao, string $tipo, array $dados): void
    {
        if ('sessao_iniciada' !== $tipo) {
            return;
        }
        $ambiente = $dados['ambiente'] ?? null;
        if (!is_array($ambiente)) {
            return;
        }
        $projeto = $ambiente['projeto'] ?? null;
        if (is_array($projeto) && is_string($projeto['nome'] ?? null)) {
            $sessao->definirProjetoSeVazio($projeto['nome']);
        }
    }

    private function auditarSegredos(Dispositivo $dispositivo, string $ip, int $segredos): void
    {
        if ($segredos < 1) {
            return;
        }
        $this->auditoria->registrar(
            TipoEventoAuditoria::SEGREDOS_OCULTADOS_NA_INGESTAO,
            $ip,
            $dispositivo->usuario(),
            $dispositivo,
            sprintf('%d segredo(s) ocultado(s) na ingestão', $segredos),
        );
    }
}
