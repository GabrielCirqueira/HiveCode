<?php

declare(strict_types=1);

namespace App\Service\Conta;

use Doctrine\ORM\EntityManagerInterface;

final class AplicarRetencaoService
{
    public function __construct(
        private readonly EntityManagerInterface $em,
    ) {
    }

    public function executar(int $dias): int
    {
        $corte = new \DateTimeImmutable(sprintf('-%d days', max(1, $dias)));

        return (int) $this->em->getConnection()->executeStatement(
            'DELETE s FROM sessao_remota s '
            . 'LEFT JOIN relatorio_de_sessao r ON r.sessao_uuid = s.uuid '
            . 'WHERE s.iniciada_em < :corte AND r.uuid IS NULL',
            ['corte' => $corte->format('Y-m-d H:i:s')],
        );
    }
}
