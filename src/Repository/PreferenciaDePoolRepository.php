<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\PreferenciaDePool;
use App\Entity\Usuario;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<PreferenciaDePool>
 */
class PreferenciaDePoolRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, PreferenciaDePool::class);
    }

    /**
     * @return list<PreferenciaDePool>
     */
    public function listarPorUsuario(Usuario $usuario): array
    {
        /** @var list<PreferenciaDePool> $lista */
        $lista = $this->createQueryBuilder('pref')
            ->innerJoin('pref.provedor', 'p')
            ->addSelect('p')
            ->where('pref.usuario = :usuario')
            ->setParameter('usuario', $usuario)
            ->orderBy('pref.ordem', 'ASC')
            ->getQuery()
            ->getResult();

        return $lista;
    }

    public function salvar(PreferenciaDePool $preferencia, bool $flush = false): void
    {
        $this->getEntityManager()->persist($preferencia);
        if ($flush) {
            $this->getEntityManager()->flush();
        }
    }

    public function remover(PreferenciaDePool $preferencia, bool $flush = false): void
    {
        $this->getEntityManager()->remove($preferencia);
        if ($flush) {
            $this->getEntityManager()->flush();
        }
    }

    public function flush(): void
    {
        $this->getEntityManager()->flush();
    }
}
