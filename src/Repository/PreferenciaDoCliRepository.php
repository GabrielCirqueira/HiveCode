<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\PreferenciaDoCli;
use App\Entity\Usuario;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<PreferenciaDoCli>
 */
class PreferenciaDoCliRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, PreferenciaDoCli::class);
    }

    public function buscarPorUsuario(Usuario $usuario): ?PreferenciaDoCli
    {
        return $this->findOneBy(['usuario' => $usuario]);
    }

    public function salvar(PreferenciaDoCli $preferencia): void
    {
        $this->getEntityManager()->persist($preferencia);
        $this->getEntityManager()->flush();
    }
}
