<?php

declare(strict_types=1);

namespace App\Service\Conta;

use App\Repository\RefreshTokenRepository;

final class EncerrarSessaoService
{
    public function __construct(
        private readonly RefreshTokenRepository $refreshTokenRepository,
        private readonly EmitirSessaoService $emitirSessaoService,
    ) {
    }

    public function executar(?string $refreshEmClaro): void
    {
        if (null === $refreshEmClaro || '' === trim($refreshEmClaro)) {
            return;
        }

        $hash = $this->emitirSessaoService->calcularHash($refreshEmClaro);
        $registro = $this->refreshTokenRepository->buscarPorHash($hash);
        if (null !== $registro) {
            $this->refreshTokenRepository->remover($registro);
        }
    }
}
