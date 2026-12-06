<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\RelatorioDeSessao;
use App\Entity\SessaoRemota;
use App\Entity\Usuario;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<RelatorioDeSessao>
 */
class RelatorioDeSessaoRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, RelatorioDeSessao::class);
    }

    public function buscarPorUuidEUsuario(string $uuid, Usuario $usuario): ?RelatorioDeSessao
    {
        return $this->findOneBy(['uuid' => $uuid, 'usuario' => $usuario]);
    }

    public function buscarPorSessao(SessaoRemota $sessao): ?RelatorioDeSessao
    {
        return $this->findOneBy(['sessao' => $sessao]);
    }

    /**
     * @return list<RelatorioDeSessao>
     */
    public function listar(Usuario $usuario, ?string $estado, ?string $causa): array
    {
        $consulta = $this->createQueryBuilder('r')
            ->where('r.usuario = :usuario')
            ->setParameter('usuario', $usuario)
            ->orderBy('r.criadoEm', 'DESC')
            ->setMaxResults(50);
        if (null !== $estado && '' !== $estado) {
            $consulta->andWhere('r.estado = :estado')->setParameter('estado', $estado);
        }
        if (null !== $causa && '' !== $causa) {
            $consulta->andWhere('r.causa = :causa')->setParameter('causa', $causa);
        }

        /** @var list<RelatorioDeSessao> $lista */
        $lista = $consulta->getQuery()->getResult();

        return $lista;
    }

    public function contarAbertos(Usuario $usuario): int
    {
        return (int) $this->createQueryBuilder('r')
            ->select('COUNT(r.uuid)')
            ->where('r.usuario = :usuario')
            ->andWhere('r.estado IN (:estados)')
            ->setParameter('usuario', $usuario)
            ->setParameter('estados', ['novo', 'em_analise'])
            ->getQuery()
            ->getSingleScalarResult();
    }

    public function salvar(RelatorioDeSessao $relatorio): void
    {
        $this->getEntityManager()->persist($relatorio);
    }

    public function excluir(RelatorioDeSessao $relatorio): void
    {
        $this->getEntityManager()->remove($relatorio);
        $this->getEntityManager()->flush();
    }

    public function flush(): void
    {
        $this->getEntityManager()->flush();
    }
}
