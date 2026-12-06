<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\EventoDeSessao;
use App\Entity\SessaoRemota;
use App\Entity\Usuario;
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

    /**
     * @return list<array<string, mixed>>
     */
    public function resumirPorProvedor(Usuario $usuario, \DateTimeImmutable $desde): array
    {
        $sql = <<<'SQL'
            SELECT JSON_UNQUOTE(JSON_EXTRACT(e.dados, '$.provedorId')) AS provedor,
                   COUNT(*) AS pedidos,
                   COALESCE(SUM(JSON_EXTRACT(e.dados, '$.entrada') + JSON_EXTRACT(e.dados, '$.saida')), 0) AS tokens
            FROM evento_de_sessao e
            INNER JOIN sessao_remota s ON s.uuid = e.sessao_uuid
            INNER JOIN usuario u ON u.id = s.usuario_id
            WHERE u.uuid = :uuid AND e.tipo = 'uso_de_tokens' AND e.instante >= :desde
            GROUP BY provedor
            SQL;

        /** @var list<array<string, mixed>> $linhas */
        $linhas = $this->getEntityManager()->getConnection()->fetchAllAssociative($sql, [
            'uuid' => $usuario->uuid(),
            'desde' => $desde->format('Y-m-d H:i:s'),
        ]);

        return $linhas;
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function contarTrocasEFalhas(Usuario $usuario, \DateTimeImmutable $desde): array
    {
        $sql = <<<'SQL'
            SELECT e.tipo AS tipo,
                   JSON_UNQUOTE(JSON_EXTRACT(e.dados, '$.para')) AS para,
                   JSON_UNQUOTE(JSON_EXTRACT(e.dados, '$.motivo')) AS motivo,
                   JSON_UNQUOTE(JSON_EXTRACT(e.dados, '$.mensagem')) AS mensagem,
                   COUNT(*) AS total
            FROM evento_de_sessao e
            INNER JOIN sessao_remota s ON s.uuid = e.sessao_uuid
            INNER JOIN usuario u ON u.id = s.usuario_id
            WHERE u.uuid = :uuid
              AND e.instante >= :desde
              AND e.tipo IN ('provedor_trocado', 'erro_ocorrido')
            GROUP BY e.tipo, para, motivo, mensagem
            SQL;

        /** @var list<array<string, mixed>> $linhas */
        $linhas = $this->getEntityManager()->getConnection()->fetchAllAssociative($sql, [
            'uuid' => $usuario->uuid(),
            'desde' => $desde->format('Y-m-d H:i:s'),
        ]);

        return $linhas;
    }

    public function salvar(EventoDeSessao $evento, bool $flush = false): void
    {
        $this->getEntityManager()->persist($evento);
        if ($flush) {
            $this->getEntityManager()->flush();
        }
    }
}
