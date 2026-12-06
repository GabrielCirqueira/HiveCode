<?php

declare(strict_types=1);

namespace App\DataObject\Catalogo;

final readonly class ResultadoImportacaoCatalogoDTO
{
    public function __construct(
        private int $criados,
        private int $atualizados,
        private int $totalModelos,
    ) {
    }

    public function criados(): int
    {
        return $this->criados;
    }

    public function atualizados(): int
    {
        return $this->atualizados;
    }

    public function totalModelos(): int
    {
        return $this->totalModelos;
    }
}
