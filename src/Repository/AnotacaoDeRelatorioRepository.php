<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\AnotacaoDeRelatorio;
use App\Entity\RelatorioDeSessao;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<AnotacaoDeRelatorio>
 */
class AnotacaoDeRelatorioRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, AnotacaoDeRelatorio::class);
    }

    /**
     * @return list<AnotacaoDeRelatorio>
     */
    public function listar(RelatorioDeSessao $relatorio): array
    {
        /** @var list<AnotacaoDeRelatorio> $lista */
        $lista = $this->findBy(['relatorio' => $relatorio], ['criadoEm' => 'ASC']);

        return $lista;
    }

    public function salvar(AnotacaoDeRelatorio $anotacao): void
    {
        $this->getEntityManager()->persist($anotacao);
        $this->getEntityManager()->flush();
    }
}
