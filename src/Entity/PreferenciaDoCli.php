<?php

declare(strict_types=1);

namespace App\Entity;

use App\Repository\PreferenciaDoCliRepository;
use App\Support\GeradorDeUuid;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity(repositoryClass: PreferenciaDoCliRepository::class)]
#[ORM\Table(name: 'preferencia_do_cli')]
#[ORM\UniqueConstraint(name: 'UNIQ_PREFERENCIA_CLI_USUARIO', fields: ['usuario'])]
class PreferenciaDoCli
{
    #[ORM\Id]
    #[ORM\Column(type: 'string', length: 36)]
    private string $uuid;

    #[ORM\OneToOne(targetEntity: Usuario::class)]
    #[ORM\JoinColumn(name: 'usuario_id', referencedColumnName: 'id', nullable: false, onDelete: 'CASCADE')]
    private Usuario $usuario;

    /** @var array<string, mixed> */
    #[ORM\Column(type: 'json')]
    private array $valores;

    #[ORM\Column(type: 'datetime_immutable')]
    private \DateTimeImmutable $atualizadoEm;

    /** @param array<string, mixed> $valores */
    public function __construct(Usuario $usuario, array $valores)
    {
        $this->uuid = GeradorDeUuid::gerar();
        $this->usuario = $usuario;
        $this->valores = $valores;
        $this->atualizadoEm = new \DateTimeImmutable();
    }

    public function uuid(): string
    {
        return $this->uuid;
    }

    public function usuario(): Usuario
    {
        return $this->usuario;
    }

    public function atualizadoEm(): \DateTimeImmutable
    {
        return $this->atualizadoEm;
    }

    /** @return array<string, mixed> */
    public function valores(): array
    {
        return $this->valores;
    }

    /** @param array<string, mixed> $valores */
    public function substituir(array $valores): void
    {
        $this->valores = $valores;
        $this->atualizadoEm = new \DateTimeImmutable();
    }
}
