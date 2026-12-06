<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\EventoDeAuditoria;
use App\Entity\Usuario;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<EventoDeAuditoria>
 */
class EventoDeAuditoriaRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, EventoDeAuditoria::class);
    }

    /**
     * @return list<EventoDeAuditoria>
     */
    public function listarRecentesPorUsuario(Usuario $usuario, int $limite = 50): array
    {
        /** @var list<EventoDeAuditoria> $lista */
        $lista = $this->createQueryBuilder('e')
            ->leftJoin('e.dispositivo', 'd')
            ->addSelect('d')
            ->where('e.usuario = :usuario')
            ->setParameter('usuario', $usuario)
            ->orderBy('e.ocorridoEm', 'DESC')
            ->setMaxResults(max(1, min(100, $limite)))
            ->getQuery()
            ->getResult();

        return $lista;
    }

    public function salvar(EventoDeAuditoria $evento, bool $flush = true): void
    {
        $this->getEntityManager()->persist($evento);
        if ($flush) {
            $this->getEntityManager()->flush();
        }
    }
}
