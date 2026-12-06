<?php

declare(strict_types=1);

namespace App\Enum;

enum EstadoDoRelatorio: string
{
    case NOVO = 'novo';
    case EM_ANALISE = 'em_analise';
    case CORRIGIDO = 'corrigido';
    case DESCARTADO = 'descartado';
}
