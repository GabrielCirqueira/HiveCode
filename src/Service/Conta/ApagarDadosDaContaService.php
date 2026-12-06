<?php

declare(strict_types=1);

namespace App\Service\Conta;

use App\Entity\SessaoRemota;
use App\Entity\Usuario;
use App\Repository\RefreshTokenRepository;
use Doctrine\ORM\EntityManagerInterface;

final class ApagarDadosDaContaService
{
    public function __construct(
        private readonly EntityManagerInterface $em,
        private readonly RefreshTokenRepository $tokens,
    ) {
    }

    public function apagarSessoes(Usuario $usuario): void
    {
        $this->em->createQuery('DELETE FROM ' . SessaoRemota::class . ' s WHERE s.usuario = :usuario')
            ->setParameter('usuario', $usuario)
            ->execute();
    }

    public function apagarConta(Usuario $usuario): void
    {
        $this->tokens->removerPorUsername($usuario->getUserIdentifier());
        $this->em->remove($usuario);
        $this->em->flush();
    }
}
