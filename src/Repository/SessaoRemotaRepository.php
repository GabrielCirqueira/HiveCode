<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\Dispositivo;
use App\Entity\SessaoRemota;
use App\Entity\Usuario;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<SessaoRemota>
 */
class SessaoRemotaRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, SessaoRemota::class);
    }

    public function buscarPorDispositivoEIdLocal(Dispositivo $dispositivo, string $idLocal): ?SessaoRemota
    {
        return $this->findOneBy([
            'dispositivo' => $dispositivo,
            'idLocal' => $idLocal,
        ]);
    }

    public function somarBytesPorUsuario(Usuario $usuario): int
    {
        $total = $this->createQueryBuilder('s')
            ->select('COALESCE(SUM(s.bytesArmazenados), 0)')
            ->where('s.usuario = :usuario')
            ->setParameter('usuario', $usuario)
            ->getQuery()
            ->getSingleScalarResult();

        return is_numeric($total) ? (int) $total : 0;
    }

    public function salvar(SessaoRemota $sessao, bool $flush = false): void
    {
        $this->getEntityManager()->persist($sessao);
        if ($flush) {
            $this->getEntityManager()->flush();
        }
    }

    public function flush(): void
    {
        $this->getEntityManager()->flush();
    }
}
