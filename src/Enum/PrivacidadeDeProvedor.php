<?php

declare(strict_types=1);

namespace App\Enum;

enum PrivacidadeDeProvedor: string
{
    case NAO_TREINA = 'nao_treina';
    case PODE_TREINAR = 'pode_treinar';
    case EXIGE_ACEITE = 'exige_aceite';

    public function isPodeTreinar(): bool
    {
        return self::PODE_TREINAR === $this || self::EXIGE_ACEITE === $this;
    }
}
