<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\ProvedorDoCatalogo;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<ProvedorDoCatalogo>
 */
class ProvedorDoCatalogoRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, ProvedorDoCatalogo::class);
    }

    /**
     * @return list<ProvedorDoCatalogo>
     */
    public function listarAtivosOrdenados(): array
    {
        /** @var list<ProvedorDoCatalogo> $resultados */
        $resultados = $this->createQueryBuilder('p')
            ->leftJoin('p.modelos', 'm')
            ->addSelect('m')
            ->where('p.ativo = :ativo')
            ->setParameter('ativo', true)
            ->orderBy('p.qualidadeParaCodigo', 'ASC')
            ->addOrderBy('p.nome', 'ASC')
            ->getQuery()
            ->getResult();

        return $resultados;
    }

    public function buscarPorSlug(string $slug): ?ProvedorDoCatalogo
    {
        return $this->findOneBy(['slug' => mb_strtolower(trim($slug))]);
    }

    public function buscarAtivoPorSlug(string $slug): ?ProvedorDoCatalogo
    {
        return $this->findOneBy(['slug' => mb_strtolower(trim($slug)), 'ativo' => true]);
    }

    public function salvar(ProvedorDoCatalogo $provedor, bool $flush = true): void
    {
        $this->getEntityManager()->persist($provedor);
        if ($flush) {
            $this->getEntityManager()->flush();
        }
    }

    public function flush(): void
    {
        $this->getEntityManager()->flush();
    }
}
