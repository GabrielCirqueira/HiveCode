<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\EventoDeSessao;
use App\Entity\SessaoRemota;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<EventoDeSessao>
 */
class EventoDeSessaoRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, EventoDeSessao::class);
    }

    public function ultimaSequencia(SessaoRemota $sessao): int
    {
        $valor = $this->createQueryBuilder('e')
            ->select('COALESCE(MAX(e.sequencia), -1)')
            ->where('e.sessao = :sessao')
            ->setParameter('sessao', $sessao)
            ->getQuery()
            ->getSingleScalarResult();

        return is_numeric($valor) ? (int) $valor : 0;
    }

    public function salvar(EventoDeSessao $evento, bool $flush = false): void
    {
        $this->getEntityManager()->persist($evento);
        if ($flush) {
            $this->getEntityManager()->flush();
        }
    }
}
