<?php

declare(strict_types=1);

namespace App\DataObject\Dispositivo;

final readonly class ResultadoTokenVinculacaoDTO
{
    public function __construct(
        private string $tokenEmClaro,
        private \DateTimeImmutable $expiraEm,
    ) {
    }

    public function tokenEmClaro(): string
    {
        return $this->tokenEmClaro;
    }

    public function expiraEm(): \DateTimeImmutable
    {
        return $this->expiraEm;
    }
}
