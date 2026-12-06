<?php

declare(strict_types=1);

namespace App\Enum;

enum EstadoDaSessaoRemota: string
{
    case ATIVA = 'ativa';
    case ENCERRADA = 'encerrada';
    case RELATADA = 'relatada';

    public function isAtiva(): bool
    {
        return self::ATIVA === $this;
    }

    public function isEncerrada(): bool
    {
        return self::ENCERRADA === $this;
    }

    public function isRelatada(): bool
    {
        return self::RELATADA === $this;
    }
}
