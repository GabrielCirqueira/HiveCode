<?php

declare(strict_types=1);

namespace App\DataObject\Dispositivo;

use App\Entity\Dispositivo;

final readonly class ResultadoPareamentoDTO
{
    public function __construct(
        private string $credencialEmClaro,
        private string $email,
        private Dispositivo $dispositivo,
    ) {
    }

    public function credencialEmClaro(): string
    {
        return $this->credencialEmClaro;
    }

    public function email(): string
    {
        return $this->email;
    }

    public function dispositivo(): Dispositivo
    {
        return $this->dispositivo;
    }
}
