<?php

declare(strict_types=1);

namespace App\Enum;

enum OrigemDaSessao: string
{
    case SINCRONIZADA = 'sincronizada';
    case RELATORIO = 'relatorio';

    public function isRelatorio(): bool
    {
        return self::RELATORIO === $this;
    }
}
