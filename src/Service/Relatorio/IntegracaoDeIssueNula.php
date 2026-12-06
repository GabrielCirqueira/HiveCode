<?php

declare(strict_types=1);

namespace App\Service\Relatorio;

use App\Entity\RelatorioDeSessao;
use Symfony\Component\DependencyInjection\Attribute\AsAlias;

#[AsAlias(IntegracaoDeIssue::class)]
final class IntegracaoDeIssueNula implements IntegracaoDeIssue
{
    public function referencia(RelatorioDeSessao $relatorio): ?string
    {
        return null;
    }
}
