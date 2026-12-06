<?php

declare(strict_types=1);

namespace App\DataObject\Cofre;

use App\Enum\EstadoDaChave;

final readonly class ResultadoVerificacaoChaveDTO
{
    public function __construct(
        private EstadoDaChave $estado,
        private string $mensagem,
        private \DateTimeImmutable $verificadaEm,
    ) {
    }

    public function estado(): EstadoDaChave
    {
        return $this->estado;
    }

    public function mensagem(): string
    {
        return $this->mensagem;
    }

    public function verificadaEm(): \DateTimeImmutable
    {
        return $this->verificadaEm;
    }
}
