<?php

declare(strict_types=1);

namespace App\Enum;

enum EstadoDaChave: string
{
    case NAO_VERIFICADA = 'nao_verificada';
    case VALIDA = 'valida';
    case INVALIDA = 'invalida';
    case SEM_COTA = 'sem_cota';

    public function isValida(): bool
    {
        return self::VALIDA === $this;
    }

    public function isUtilizavel(): bool
    {
        return self::VALIDA === $this || self::NAO_VERIFICADA === $this || self::SEM_COTA === $this;
    }
}
