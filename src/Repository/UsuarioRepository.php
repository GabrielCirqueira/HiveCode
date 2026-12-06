<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\Usuario;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;
use Symfony\Component\Security\Core\Exception\UnsupportedUserException;
use Symfony\Component\Security\Core\User\PasswordAuthenticatedUserInterface;
use Symfony\Component\Security\Core\User\PasswordUpgraderInterface;

/**
 * @extends ServiceEntityRepository<Usuario>
 */
class UsuarioRepository extends ServiceEntityRepository implements PasswordUpgraderInterface
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, Usuario::class);
    }

    public function salvar(Usuario $usuario, bool $flush = true): void
    {
        $this->getEntityManager()->persist($usuario);
        if ($flush) {
            $this->getEntityManager()->flush();
        }
    }

    public function usernameJaExiste(string $username): bool
    {
        return $this->count(['username' => mb_strtolower(trim($username))]) > 0;
    }

    public function emailJaExiste(string $email): bool
    {
        return $this->count(['email' => mb_strtolower(trim($email))]) > 0;
    }

    public function buscarPorEmail(string $email): ?Usuario
    {
        return $this->findOneBy(['email' => mb_strtolower(trim($email))]);
    }

    public function buscarPorUuid(string $uuid): ?Usuario
    {
        return $this->findOneBy(['uuid' => $uuid]);
    }

    public function upgradePassword(PasswordAuthenticatedUserInterface $user, string $newHashedPassword): void
    {
        if (!$user instanceof Usuario) {
            throw new UnsupportedUserException(sprintf('Instâncias de "%s" não são suportadas.', $user::class));
        }
        $user->setPassword($newHashedPassword);
        $this->getEntityManager()->flush();
    }
}
