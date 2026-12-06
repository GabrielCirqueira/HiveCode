<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\TokenDeVinculacao;
use App\Entity\Usuario;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<TokenDeVinculacao>
 */
class TokenDeVinculacaoRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, TokenDeVinculacao::class);
    }

    /**
     * @return list<TokenDeVinculacao>
     */
    public function listarAtivosPorUsuarioOrdenadosPorCriacao(
        Usuario $usuario,
        \DateTimeImmutable $agora,
    ): array {
        /** @var list<TokenDeVinculacao> $resultados */
        $resultados = $this->createQueryBuilder('t')
            ->where('t.usuario = :usuario')
            ->andWhere('t.usadoEm IS NULL')
            ->andWhere('t.expiraEm > :agora')
            ->setParameter('usuario', $usuario)
            ->setParameter('agora', $agora)
            ->orderBy('t.criadoEm', 'ASC')
            ->getQuery()
            ->getResult();

        return $resultados;
    }

    public function buscarPorHash(string $hash): ?TokenDeVinculacao
    {
        return $this->findOneBy(['hashDoToken' => $hash]);
    }

    public function consumirAtomicamentePorHash(string $hash, \DateTimeImmutable $agora): bool
    {
        $afetados = $this->createQueryBuilder('t')
            ->update()
            ->set('t.usadoEm', ':agora')
            ->where('t.hashDoToken = :hash')
            ->andWhere('t.usadoEm IS NULL')
            ->andWhere('t.expiraEm > :agora')
            ->setParameter('hash', $hash)
            ->setParameter('agora', $agora)
            ->getQuery()
            ->execute();

        return is_int($afetados) && 1 === $afetados;
    }

    public function removerExpiradosAntes(\DateTimeImmutable $corte): int
    {
        $afetados = $this->createQueryBuilder('t')
            ->delete()
            ->where('t.expiraEm < :corte')
            ->setParameter('corte', $corte)
            ->getQuery()
            ->execute();

        return is_int($afetados) ? $afetados : 0;
    }

    public function salvar(TokenDeVinculacao $token, bool $flush = true): void
    {
        $this->getEntityManager()->persist($token);
        if ($flush) {
            $this->getEntityManager()->flush();
        }
    }

    public function flush(): void
    {
        $this->getEntityManager()->flush();
    }
}
