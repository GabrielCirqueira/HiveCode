<?php

declare(strict_types=1);

namespace App\DataObject\Cofre;

use App\Entity\ProvedorDoCatalogo;
use App\Enum\EstadoDaChave;

final readonly class ChaveReveladaDTO
{
    public function __construct(
        private ProvedorDoCatalogo $provedor,
        private string $chaveEmClaro,
        private EstadoDaChave $estado,
    ) {
    }

    public function provedor(): ProvedorDoCatalogo
    {
        return $this->provedor;
    }

    public function chaveEmClaro(): string
    {
        return $this->chaveEmClaro;
    }

    public function estado(): EstadoDaChave
    {
        return $this->estado;
    }
}
