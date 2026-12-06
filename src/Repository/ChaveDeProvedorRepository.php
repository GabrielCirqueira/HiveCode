<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\ChaveDeProvedor;
use App\Entity\ProvedorDoCatalogo;
use App\Entity\Usuario;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<ChaveDeProvedor>
 */
class ChaveDeProvedorRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, ChaveDeProvedor::class);
    }

    /**
     * @return list<ChaveDeProvedor>
     */
    public function listarAtivasPorUsuario(Usuario $usuario): array
    {
        /** @var list<ChaveDeProvedor> $resultados */
        $resultados = $this->createQueryBuilder('c')
            ->innerJoin('c.provedor', 'p')
            ->addSelect('p')
            ->where('c.usuario = :usuario')
            ->andWhere('c.removidaEm IS NULL')
            ->setParameter('usuario', $usuario)
            ->orderBy('p.qualidadeParaCodigo', 'ASC')
            ->getQuery()
            ->getResult();

        return $resultados;
    }

    public function buscarAtivaPorUsuarioEProvedor(
        Usuario $usuario,
        ProvedorDoCatalogo $provedor,
    ): ?ChaveDeProvedor {
        return $this->findOneBy([
            'usuario' => $usuario,
            'provedor' => $provedor,
            'removidaEm' => null,
        ]);
    }

    public function buscarAtivaPorUuidEUsuario(string $uuid, Usuario $usuario): ?ChaveDeProvedor
    {
        return $this->findOneBy([
            'uuid' => $uuid,
            'usuario' => $usuario,
            'removidaEm' => null,
        ]);
    }

    /**
     * @return list<ChaveDeProvedor>
     */
    public function listarTodasAtivas(): array
    {
        /** @var list<ChaveDeProvedor> $resultados */
        $resultados = $this->createQueryBuilder('c')
            ->where('c.removidaEm IS NULL')
            ->getQuery()
            ->getResult();

        return $resultados;
    }

    public function salvar(ChaveDeProvedor $chave, bool $flush = true): void
    {
        $this->getEntityManager()->persist($chave);
        if ($flush) {
            $this->getEntityManager()->flush();
        }
    }

    public function flush(): void
    {
        $this->getEntityManager()->flush();
    }
}
