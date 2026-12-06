<?php

declare(strict_types=1);

namespace App\Enum;

enum CausaDoRelatorio: string
{
    case MODELO = 'modelo';
    case PROVEDOR = 'provedor';
    case FERRAMENTA = 'ferramenta';
    case PROMPT = 'prompt';
    case BUG_DO_CLI = 'bug_do_cli';
    case AMBIENTE = 'ambiente';
    case OUTRA = 'outra';
}
