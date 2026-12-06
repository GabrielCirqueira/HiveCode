<?php

declare(strict_types=1);

namespace App\Enum;

enum PlanoDeProvedor: string
{
    case GRATIS = 'gratis';
    case GRATIS_COM_CARTAO = 'gratis_com_cartao';
    case CREDITO_INICIAL = 'credito_inicial';
    case PAGO = 'pago';

    public function isGratuito(): bool
    {
        return self::GRATIS === $this || self::GRATIS_COM_CARTAO === $this;
    }
}
