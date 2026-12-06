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

    public function primeiroDoTipo(SessaoRemota $sessao, string $tipo): ?EventoDeSessao
    {
        return $this->findOneBy(['sessao' => $sessao, 'tipo' => $tipo], ['sequencia' => 'ASC']);
    }

    public function ultimoDoTipo(SessaoRemota $sessao, string $tipo): ?EventoDeSessao
    {
        return $this->findOneBy(['sessao' => $sessao, 'tipo' => $tipo], ['sequencia' => 'DESC']);
    }

    public function provedorAntes(SessaoRemota $sessao, int $sequencia): ?EventoDeSessao
    {
        /** @var EventoDeSessao|null $evento */
        $evento = $this->createQueryBuilder('e')
            ->where('e.sessao = :sessao')
            ->andWhere('e.tipo = :tipo')
            ->andWhere('e.sequencia <= :sequencia')
            ->setParameter('sessao', $sessao)
            ->setParameter('tipo', 'provedor_trocado')
            ->setParameter('sequencia', $sequencia)
            ->orderBy('e.sequencia', 'DESC')
            ->setMaxResults(1)
            ->getQuery()
            ->getOneOrNullResult();

        return $evento;
    }

    public function buscarInicio(SessaoRemota $sessao): ?EventoDeSessao
    {
        return $this->findOneBy(['sessao' => $sessao, 'tipo' => 'sessao_iniciada'], ['sequencia' => 'ASC']);
    }

    /**
     * @param list<string> $tipos
     *
     * @return list<EventoDeSessao>
     */
    public function listarJanela(SessaoRemota $sessao, int $depois, int $limite, array $tipos): array
    {
        $consulta = $this->createQueryBuilder('e')
            ->where('e.sessao = :sessao')
            ->andWhere('e.sequencia > :depois')
            ->setParameter('sessao', $sessao)
            ->setParameter('depois', $depois)
            ->orderBy('e.sequencia', 'ASC')
            ->setMaxResults(max(1, min(200, $limite)) + 1);
        if ([] !== $tipos) {
            $consulta->andWhere('e.tipo IN (:tipos)')->setParameter('tipos', $tipos);
        }

        /** @var list<EventoDeSessao> $lista */
        $lista = $consulta->getQuery()->getResult();

        return $lista;
    }

    public function salvar(EventoDeSessao $evento, bool $flush = false): void
    {
        $this->getEntityManager()->persist($evento);
        if ($flush) {
            $this->getEntityManager()->flush();
        }
    }
}
