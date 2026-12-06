<?php

declare(strict_types=1);

namespace App\Repository;

use App\DataObject\Sessao\FiltroDeSessoes;
use App\Entity\Dispositivo;
use App\Entity\SessaoRemota;
use App\Entity\Usuario;
use DateTimeImmutable;
use Doctrine\ORM\QueryBuilder;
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

    public function buscarPorUuidEUsuario(string $uuid, Usuario $usuario): ?SessaoRemota
    {
        return $this->findOneBy([
            'uuid' => $uuid,
            'usuario' => $usuario,
        ]);
    }

    /**
     * @return list<SessaoRemota>
     */
    public function listar(Usuario $usuario, FiltroDeSessoes $filtro): array
    {
        $consulta = $this->createQueryBuilder('s')
            ->where('s.usuario = :usuario')
            ->setParameter('usuario', $usuario)
            ->orderBy('s.iniciadaEm', 'DESC')
            ->addOrderBy('s.uuid', 'DESC')
            ->setMaxResults($filtro->limite() + 1);
        $this->aplicarFiltros($consulta, $filtro);

        /** @var list<SessaoRemota> $lista */
        $lista = $consulta->getQuery()->getResult();

        return $lista;
    }

    public function excluir(SessaoRemota $sessao): void
    {
        $this->getEntityManager()->remove($sessao);
        $this->getEntityManager()->flush();
    }

    public function contar(Usuario $usuario): int
    {
        return (int) $this->createQueryBuilder('s')
            ->select('COUNT(s.uuid)')
            ->where('s.usuario = :usuario')
            ->setParameter('usuario', $usuario)
            ->getQuery()
            ->getSingleScalarResult();
    }

    public function contarDispositivosAoVivo(Usuario $usuario, \DateTimeImmutable $desde): int
    {
        return (int) $this->createQueryBuilder('s')
            ->select('COUNT(DISTINCT s.dispositivo)')
            ->where('s.usuario = :usuario')
            ->andWhere('s.ultimoEventoEm >= :desde')
            ->setParameter('usuario', $usuario)
            ->setParameter('desde', $desde)
            ->getQuery()
            ->getSingleScalarResult();
    }

    /**
     * @return list<SessaoRemota>
     */
    public function listarRecentes(Usuario $usuario, int $limite): array
    {
        /** @var list<SessaoRemota> $lista */
        $lista = $this->createQueryBuilder('s')
            ->where('s.usuario = :usuario')
            ->setParameter('usuario', $usuario)
            ->orderBy('s.iniciadaEm', 'DESC')
            ->setMaxResults(max(1, min(5, $limite)))
            ->getQuery()
            ->getResult();

        return $lista;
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

    private function aplicarFiltros(QueryBuilder $consulta, FiltroDeSessoes $filtro): void
    {
        $this->aplicarTexto($consulta, $filtro);
        $this->aplicarPeriodo($consulta, $filtro);
        $this->aplicarCursor($consulta, $filtro);
    }

    private function aplicarTexto(QueryBuilder $consulta, FiltroDeSessoes $filtro): void
    {
        if (null !== $filtro->projeto()) {
            $consulta->andWhere('s.projeto = :projeto')->setParameter('projeto', $filtro->projeto());
        }
        if (null !== $filtro->estado()) {
            $consulta->andWhere('s.estado = :estado')->setParameter('estado', $filtro->estado());
        }
        if (null !== $filtro->texto()) {
            $consulta->andWhere('s.titulo LIKE :texto')->setParameter('texto', '%' . $filtro->texto() . '%');
        }
        if (null !== $filtro->provedor()) {
            $consulta
                ->andWhere('s.provedoresUsados LIKE :provedor')
                ->setParameter('provedor', '%"' . $filtro->provedor() . '"%');
        }
    }

    private function aplicarPeriodo(QueryBuilder $consulta, FiltroDeSessoes $filtro): void
    {
        $desde = $this->instante($filtro->desde());
        $ate = $this->fimDoDia($filtro->ate());
        if (null !== $desde) {
            $consulta->andWhere('s.iniciadaEm >= :desde')->setParameter('desde', $desde);
        }
        if (null !== $ate) {
            $consulta->andWhere('s.iniciadaEm <= :ate')->setParameter('ate', $ate);
        }
    }

    private function aplicarCursor(QueryBuilder $consulta, FiltroDeSessoes $filtro): void
    {
        $cursor = $filtro->cursor();
        if (null === $cursor || !str_contains($cursor, '|')) {
            return;
        }
        [$instante, $uuid] = explode('|', $cursor, 2);
        $data = $this->instante($instante);
        if (null === $data || '' === $uuid) {
            return;
        }
        $consulta
            ->andWhere('s.iniciadaEm < :cursorData OR (s.iniciadaEm = :cursorData AND s.uuid < :cursorUuid)')
            ->setParameter('cursorData', $data)
            ->setParameter('cursorUuid', $uuid);
    }

    private function fimDoDia(?string $valor): ?DateTimeImmutable
    {
        $instante = $this->instante($valor);
        if (null === $instante || null === $valor || 10 !== strlen(trim($valor))) {
            return $instante;
        }

        return $instante->setTime(23, 59, 59);
    }

    private function instante(?string $valor): ?DateTimeImmutable
    {
        if (null === $valor) {
            return null;
        }
        try {
            return new DateTimeImmutable($valor);
        } catch (\Exception) {
            return null;
        }
    }
}
