<?php

declare(strict_types=1);

namespace App\Service\Dispositivo;

use App\Repository\DispositivoRepository;
use App\Repository\TokenDeVinculacaoRepository;

final class LimparVinculacoesService
{
    public function __construct(
        private readonly TokenDeVinculacaoRepository $tokenRepository,
        private readonly DispositivoRepository $dispositivoRepository,
    ) {
    }

    /**
     * @return array{tokensRemovidos: int, dispositivosRemovidos: int}
     */
    public function executar(int $diasRetencaoTokens = 1, int $diasRetencaoRevogados = 30): array
    {
        $agora = new \DateTimeImmutable();
        $corteTokens = $agora->modify(sprintf('-%d days', max(0, $diasRetencaoTokens)));
        $corteRevogados = $agora->modify(sprintf('-%d days', max(1, $diasRetencaoRevogados)));

        $tokensRemovidos = $this->tokenRepository->removerExpiradosAntes($corteTokens);
        $dispositivosRemovidos = $this->dispositivoRepository->removerRevogadosAntigosAntes($corteRevogados);

        return [
            'tokensRemovidos' => $tokensRemovidos,
            'dispositivosRemovidos' => $dispositivosRemovidos,
        ];
    }
}
