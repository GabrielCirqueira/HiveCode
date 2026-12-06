<?php

declare(strict_types=1);

namespace App\Service\Conta;

use App\DataObject\Conta\ResultadoAutenticacaoDTO;
use App\Exception\Conta\ContaException;
use App\Repository\RefreshTokenRepository;
use App\Repository\UsuarioRepository;

final class RenovarSessaoService
{
    public function __construct(
        private readonly RefreshTokenRepository $refreshTokenRepository,
        private readonly UsuarioRepository $usuarioRepository,
        private readonly EmitirSessaoService $emitirSessaoService,
    ) {
    }

    public function executar(?string $refreshEmClaro): ResultadoAutenticacaoDTO
    {
        if (null === $refreshEmClaro || '' === trim($refreshEmClaro)) {
            throw ContaException::sessaoExpirada();
        }

        $hash = $this->emitirSessaoService->calcularHash($refreshEmClaro);
        $registro = $this->refreshTokenRepository->buscarPorHash($hash);

        if (null === $registro || !$registro->isValid()) {
            if (null !== $registro) {
                $this->refreshTokenRepository->remover($registro);
            }

            throw ContaException::sessaoExpirada();
        }

        $usuario = $this->usuarioRepository->buscarPorEmail((string) $registro->getUsername());
        $this->refreshTokenRepository->remover($registro);

        if (null === $usuario) {
            throw ContaException::sessaoExpirada();
        }

        return $this->emitirSessaoService->executar($usuario);
    }
}
