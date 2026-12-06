<?php

declare(strict_types=1);

namespace App\Enum;

enum FormatoDeProvedor: string
{
    case OPENAI = 'openai';
    case GEMINI = 'gemini';
    case COHERE = 'cohere';
}
