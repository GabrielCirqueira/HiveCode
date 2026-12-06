<?php

declare(strict_types=1);

namespace App\Service\Dispositivo;

use App\DataObject\Dispositivo\ResultadoTokenVinculacaoDTO;
use App\Entity\TokenDeVinculacao;
use App\Entity\Usuario;
use App\Repository\TokenDeVinculacaoRepository;

final class GerarTokenDeVinculacaoService
{
    private const string ALFABETO_SEM_AMBIGUOS = '23456789ABCDEFGHJKMNPQRSTVWXYZ';
    private const string PREFIXO_TOKEN = 'HIVE';
    private const int TAMANHO_BLOCO = 4;
    private const int TTL_MINUTOS = 10;
    private const int MAXIMO_TOKENS_ATIVOS = 5;
    private const string ALGORITMO_HASH = 'sha256';

    public function __construct(
        private readonly TokenDeVinculacaoRepository $tokenRepository,
    ) {
    }

    public function executar(Usuario $usuario, string $ipDeCriacao): ResultadoTokenVinculacaoDTO
    {
        $agora = new \DateTimeImmutable();
        $ativos = $this->tokenRepository->listarAtivosPorUsuarioOrdenadosPorCriacao($usuario, $agora);

        $excedente = count($ativos) - self::MAXIMO_TOKENS_ATIVOS + 1;
        for ($i = 0; $i < $excedente; ++$i) {
            if (isset($ativos[$i])) {
                $ativos[$i]->marcarComoUsado($agora);
                $this->tokenRepository->salvar($ativos[$i], false);
            }
        }

        $tokenEmClaro = $this->gerarCodigoLegivel();
        $hash = self::calcularHash($tokenEmClaro);
        $expiraEm = $agora->modify('+'.self::TTL_MINUTOS.' minutes');

        $registro = new TokenDeVinculacao($usuario, $hash, $expiraEm, $ipDeCriacao);
        $this->tokenRepository->salvar($registro, true);

        return new ResultadoTokenVinculacaoDTO($tokenEmClaro, $expiraEm);
    }

    public static function calcularHash(string $tokenEmClaro): string
    {
        return hash(self::ALGORITMO_HASH, strtoupper(trim($tokenEmClaro)));
    }

    private function gerarCodigoLegivel(): string
    {
        return sprintf(
            '%s-%s-%s',
            self::PREFIXO_TOKEN,
            $this->gerarBloco(self::TAMANHO_BLOCO),
            $this->gerarBloco(self::TAMANHO_BLOCO),
        );
    }

    private function gerarBloco(int $tamanho): string
    {
        $maxIndice = strlen(self::ALFABETO_SEM_AMBIGUOS) - 1;
        $saida = '';

        for ($i = 0; $i < $tamanho; ++$i) {
            $saida .= self::ALFABETO_SEM_AMBIGUOS[random_int(0, $maxIndice)];
        }

        return $saida;
    }
}
