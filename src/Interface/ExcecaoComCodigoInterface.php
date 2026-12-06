<?php

declare(strict_types=1);

namespace App\Interface;

interface ExcecaoComCodigoInterface
{
    public function codigoDeErro(): string;
}
