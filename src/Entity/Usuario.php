<?php

declare(strict_types=1);

namespace App\Entity;

use App\DataObject\Conta\CadastrarContaDTO;
use App\Repository\UsuarioRepository;
use App\Support\GeradorDeUuid;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Security\Core\User\PasswordAuthenticatedUserInterface;
use Symfony\Component\Security\Core\User\UserInterface;

#[ORM\Entity(repositoryClass: UsuarioRepository::class)]
#[ORM\Table(name: 'usuario')]
#[ORM\UniqueConstraint(name: 'UNIQ_USUARIO_USERNAME', fields: ['username'])]
#[ORM\UniqueConstraint(name: 'UNIQ_USUARIO_EMAIL', fields: ['email'])]
#[ORM\UniqueConstraint(name: 'UNIQ_USUARIO_UUID', fields: ['uuid'])]
class Usuario implements UserInterface, PasswordAuthenticatedUserInterface
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column(type: 'integer')]
    private ?int $id = null;

    #[ORM\Column(type: 'string', length: 36, unique: true)]
    private string $uuid;

    #[ORM\Column(type: 'string', length: 255)]
    private string $nomeCompleto;

    #[ORM\Column(type: 'string', length: 180, unique: true)]
    private string $email;

    #[ORM\Column(type: 'string', length: 180, unique: true)]
    private string $username;

    #[ORM\Column(type: 'string')]
    private string $password;

    /** @var list<string> */
    #[ORM\Column(type: 'json')]
    private array $roles = [];

    #[ORM\Column(type: 'datetime_immutable')]
    private \DateTimeImmutable $criadoEm;

    #[ORM\Column(type: 'datetime_immutable')]
    private \DateTimeImmutable $atualizadoEm;

    public function __construct(string $nomeCompleto, string $emailOuUsername)
    {
        $identificador = mb_strtolower(trim($emailOuUsername));
        $this->uuid = GeradorDeUuid::gerar();
        $this->nomeCompleto = trim($nomeCompleto);
        $this->email = $identificador;
        $this->username = $identificador;
        $this->password = '';
        $this->criadoEm = new \DateTimeImmutable();
        $this->atualizadoEm = new \DateTimeImmutable();
    }

    public static function fromDTO(CadastrarContaDTO $dto): self
    {
        return new self($dto->nome(), $dto->email());
    }

    public function getId(): ?int
    {
        return $this->id;
    }

    public function uuid(): string
    {
        return $this->uuid;
    }

    public function nome(): string
    {
        return $this->nomeCompleto;
    }

    public function getNomeCompleto(): string
    {
        return $this->nomeCompleto;
    }

    public function setNomeCompleto(string $nomeCompleto): static
    {
        $this->nomeCompleto = trim($nomeCompleto);
        $this->atualizadoEm = new \DateTimeImmutable();

        return $this;
    }

    public function email(): string
    {
        return $this->email;
    }

    public function getUsername(): string
    {
        return $this->username;
    }

    /** @return non-empty-string */
    public function getUserIdentifier(): string
    {
        return '' !== $this->email ? $this->email : $this->username;
    }

    public function setUsername(string $username): static
    {
        $normalizado = mb_strtolower(trim($username));
        $this->username = $normalizado;
        $this->email = $normalizado;
        $this->atualizadoEm = new \DateTimeImmutable();

        return $this;
    }

    public function getPassword(): string
    {
        return $this->password;
    }

    public function setPassword(string $password): static
    {
        $this->password = $password;
        $this->atualizadoEm = new \DateTimeImmutable();

        return $this;
    }

    /** @return list<string> */
    public function getRoles(): array
    {
        $roles = $this->roles;
        $roles[] = 'ROLE_USER';

        return array_values(array_unique($roles));
    }

    /** @param list<string> $roles */
    public function setRoles(array $roles): static
    {
        $this->roles = $roles;

        return $this;
    }

    public function eraseCredentials(): void
    {
    }

    public function criadoEm(): \DateTimeImmutable
    {
        return $this->criadoEm;
    }

    public function getCriadoEm(): \DateTimeImmutable
    {
        return $this->criadoEm;
    }

    public function atualizadoEm(): \DateTimeImmutable
    {
        return $this->atualizadoEm;
    }

    public function getAtualizadoEm(): \DateTimeImmutable
    {
        return $this->atualizadoEm;
    }
}
