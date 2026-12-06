<?php

declare(strict_types=1);

namespace App\DataObject\Conta;

use App\Entity\Usuario;

final readonly class ResultadoAutenticacaoDTO
{
    public function __construct(
        private Usuario $usuario,
        private string $token,
        private string $refreshToken,
        private \DateTimeImmutable $refreshExpiraEm,
    ) {
    }

    public function usuario(): Usuario
    {
        return $this->usuario;
    }

    public function token(): string
    {
        return $this->token;
    }

    public function refreshToken(): string
    {
        return $this->refreshToken;
    }

    public function refreshExpiraEm(): \DateTimeImmutable
    {
        return $this->refreshExpiraEm;
    }
}
