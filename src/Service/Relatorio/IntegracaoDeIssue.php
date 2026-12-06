<?php

declare(strict_types=1);

namespace App\Service\Relatorio;

use App\Entity\RelatorioDeSessao;

interface IntegracaoDeIssue
{
    public function referencia(RelatorioDeSessao $relatorio): ?string;
}
