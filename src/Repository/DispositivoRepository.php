<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\Dispositivo;
use App\Entity\Usuario;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<Dispositivo>
 */
class DispositivoRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, Dispositivo::class);
    }

    public function buscarPorHashDaCredencial(string $hash): ?Dispositivo
    {
        return $this->createQueryBuilder('d')
            ->innerJoin('d.usuario', 'u')
            ->addSelect('u')
            ->where('d.hashDaCredencial = :hash')
            ->setParameter('hash', $hash)
            ->getQuery()
            ->getOneOrNullResult();
    }

    /**
     * @return list<Dispositivo>
     */
    public function listarAtivosPorUsuario(Usuario $usuario): array
    {
        /** @var list<Dispositivo> $resultados */
        $resultados = $this->createQueryBuilder('d')
            ->where('d.usuario = :usuario')
            ->andWhere('d.revogadoEm IS NULL')
            ->setParameter('usuario', $usuario)
            ->orderBy('d.ultimoAcessoEm', 'DESC')
            ->addOrderBy('d.criadoEm', 'DESC')
            ->getQuery()
            ->getResult();

        return $resultados;
    }

    public function contarAtivos(Usuario $usuario): int
    {
        return (int) $this->createQueryBuilder('d')
            ->select('COUNT(d.uuid)')
            ->where('d.usuario = :usuario')
            ->andWhere('d.revogadoEm IS NULL')
            ->setParameter('usuario', $usuario)
            ->getQuery()
            ->getSingleScalarResult();
    }

    public function buscarAtivoPorUuidEUsuario(string $uuid, Usuario $usuario): ?Dispositivo
    {
        return $this->findOneBy([
            'uuid' => $uuid,
            'usuario' => $usuario,
            'revogadoEm' => null,
        ]);
    }

    public function revogarTodosPorUsuario(Usuario $usuario, \DateTimeImmutable $agora): int
    {
        $afetados = $this->createQueryBuilder('d')
            ->update()
            ->set('d.revogadoEm', ':agora')
            ->where('d.usuario = :usuario')
            ->andWhere('d.revogadoEm IS NULL')
            ->setParameter('usuario', $usuario)
            ->setParameter('agora', $agora)
            ->getQuery()
            ->execute();

        return is_int($afetados) ? $afetados : 0;
    }

    public function removerRevogadosAntigosAntes(\DateTimeImmutable $corte): int
    {
        $afetados = $this->createQueryBuilder('d')
            ->delete()
            ->where('d.revogadoEm IS NOT NULL')
            ->andWhere('d.revogadoEm < :corte')
            ->setParameter('corte', $corte)
            ->getQuery()
            ->execute();

        return is_int($afetados) ? $afetados : 0;
    }

    public function salvar(Dispositivo $dispositivo, bool $flush = true): void
    {
        $this->getEntityManager()->persist($dispositivo);
        if ($flush) {
            $this->getEntityManager()->flush();
        }
    }

    public function flush(): void
    {
        $this->getEntityManager()->flush();
    }
}
