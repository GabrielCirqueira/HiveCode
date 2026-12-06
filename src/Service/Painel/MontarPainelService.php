<?php

declare(strict_types=1);

namespace App\Service\Painel;

use App\Entity\ChaveDeProvedor;
use App\Entity\SessaoRemota;
use App\Entity\Usuario;
use App\Enum\EstadoDaChave;
use App\Repository\ChaveDeProvedorRepository;
use App\Repository\DispositivoRepository;
use App\Repository\EventoDeSessaoRepository;
use App\Repository\RelatorioDeSessaoRepository;
use App\Repository\SessaoRemotaRepository;
use DateTimeImmutable;

final class MontarPainelService
{
    public function __construct(
        private readonly DispositivoRepository $dispositivos,
        private readonly ChaveDeProvedorRepository $chaves,
        private readonly SessaoRemotaRepository $sessoes,
        private readonly RelatorioDeSessaoRepository $relatorios,
        private readonly EventoDeSessaoRepository $eventos,
    ) {
    }

    /**
     * @return array<string, mixed>
     */
    public function executar(Usuario $usuario): array
    {
        $agora = new DateTimeImmutable();
        $desde = $agora->modify('-30 seconds');
        $semana = $agora->modify('-7 days');
        $chaves = $this->chaves->listarAtivasPorUsuario($usuario);
        $validas = count(array_filter(
            $chaves,
            static fn (ChaveDeProvedor $chave): bool => EstadoDaChave::VALIDA === $chave->estado(),
        ));
        $alertas = count(array_filter(
            $chaves,
            static fn (ChaveDeProvedor $chave): bool => EstadoDaChave::INVALIDA === $chave->estado()
                || EstadoDaChave::SEM_COTA === $chave->estado(),
        ));
        $totalDeSessoes = $this->sessoes->contar($usuario);
        $totalDeDispositivos = $this->dispositivos->contarAtivos($usuario);
        $checklist = $this->checklist(count($chaves) > 0, $totalDeDispositivos > 0, $totalDeSessoes > 0);

        return [
            'dispositivos' => [
                'total' => $totalDeDispositivos,
                'online' => $this->sessoes->contarDispositivosAoVivo($usuario, $desde),
            ],
            'chaves' => [
                'total' => count($chaves),
                'validas' => $validas,
                'alertas' => $alertas,
            ],
            'sessoesRecentes' => array_map($this->sessao(...), $this->sessoes->listarRecentes($usuario, 5)),
            'relatoriosAbertos' => $this->relatorios->contarAbertos($usuario),
            'checklist' => $checklist,
            'semana' => $this->semana($usuario, $semana),
            'emEspera' => $this->emEspera($usuario, $semana),
        ];
    }

    /**
     * @return list<array{id: string, rotulo: string, destino: string, feito: bool}>
     */
    private function checklist(bool $temChave, bool $vinculado, bool $temSessao): array
    {
        $itens = [
            ['id' => 'chave', 'rotulo' => 'Criar uma chave', 'destino' => '/app/chaves', 'feito' => $temChave],
            ['id' => 'cli', 'rotulo' => 'Instalar o CLI', 'destino' => '/cli', 'feito' => $vinculado],
            ['id' => 'vincular', 'rotulo' => 'Vincular o CLI', 'destino' => '/app/dispositivos', 'feito' => $vinculado],
            [
                'id' => 'sessao',
                'rotulo' => 'Rodar a primeira sessão',
                'destino' => '/app/sessoes',
                'feito' => $temSessao,
            ],
        ];
        if ([] === array_filter($itens, static fn (array $item): bool => !$item['feito'])) {
            return [];
        }

        return $itens;
    }

    /**
     * @return list<array<string, int|string>>
     */
    private function semana(Usuario $usuario, DateTimeImmutable $desde): array
    {
        $porProvedor = [];
        foreach ($this->eventos->resumirPorProvedor($usuario, $desde) as $linha) {
            $nome = is_string($linha['provedor']) && '' !== $linha['provedor'] ? $linha['provedor'] : 'desconhecido';
            $porProvedor[$nome] = [
                'provedor' => $nome,
                'pedidos' => (int) $linha['pedidos'],
                'trocas' => 0,
                'limite' => 0,
                'tokens' => (int) $linha['tokens'],
            ];
        }
        foreach ($this->eventos->contarTrocasEFalhas($usuario, $desde) as $linha) {
            $nome = $this->nomeDaLinha($linha);
            $porProvedor[$nome] ??= ['provedor' => $nome, 'pedidos' => 0, 'trocas' => 0, 'limite' => 0, 'tokens' => 0];
            if ('provedor_trocado' === $linha['tipo']) {
                $porProvedor[$nome]['trocas'] += (int) $linha['total'];
            }
            $texto = (string) ($linha['motivo'] ?? '') . (string) ($linha['mensagem'] ?? '');
            if (str_contains($texto, '429')) {
                $porProvedor[$nome]['limite'] += (int) $linha['total'];
            }
        }

        return array_values($porProvedor);
    }

    /**
     * @param array<string, mixed> $linha
     */
    private function nomeDaLinha(array $linha): string
    {
        if (is_string($linha['para']) && '' !== $linha['para']) {
            return $linha['para'];
        }

        return 'desconhecido';
    }

    /**
     * @return list<array{provedor: string, voltaEmSegundos: int}>
     */
    private function emEspera(Usuario $usuario, DateTimeImmutable $desde): array
    {
        $espera = [];
        foreach ($this->eventos->contarTrocasEFalhas($usuario, $desde) as $linha) {
            if ('provedor_trocado' !== $linha['tipo'] || !str_contains((string) ($linha['motivo'] ?? ''), '429')) {
                continue;
            }
            $nome = $this->nomeDaLinha($linha);
            $espera[$nome] = ['provedor' => $nome, 'voltaEmSegundos' => 0];
        }

        return array_values($espera);
    }

    /**
     * @return array<string, mixed>
     */
    private function sessao(SessaoRemota $sessao): array
    {
        return [
            'uuid' => $sessao->uuid(),
            'titulo' => $sessao->titulo() ?? 'Sessão sem título',
            'estado' => $sessao->estado()->value,
            'aoVivo' => $sessao->isAoVivo(new DateTimeImmutable()),
        ];
    }
}
