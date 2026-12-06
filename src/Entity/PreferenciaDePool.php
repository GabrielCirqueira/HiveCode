<?php

declare(strict_types=1);

namespace App\Entity;

use App\Repository\PreferenciaDePoolRepository;
use App\Support\GeradorDeUuid;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity(repositoryClass: PreferenciaDePoolRepository::class)]
#[ORM\Table(name: 'preferencia_pool')]
#[ORM\UniqueConstraint(name: 'UNIQ_PREFERENCIA_POOL_USUARIO_PROVEDOR', fields: ['usuario', 'provedor'])]
#[ORM\Index(name: 'IDX_PREFERENCIA_POOL_USUARIO_ORDEM', columns: ['usuario_id', 'ordem'])]
class PreferenciaDePool
{
    #[ORM\Id]
    #[ORM\Column(type: 'string', length: 36)]
    private string $uuid;

    #[ORM\ManyToOne(targetEntity: Usuario::class)]
    #[ORM\JoinColumn(name: 'usuario_id', referencedColumnName: 'id', nullable: false, onDelete: 'CASCADE')]
    private Usuario $usuario;

    #[ORM\ManyToOne(targetEntity: ProvedorDoCatalogo::class)]
    #[ORM\JoinColumn(name: 'provedor_uuid', referencedColumnName: 'uuid', nullable: false, onDelete: 'CASCADE')]
    private ProvedorDoCatalogo $provedor;

    #[ORM\Column(type: 'string', length: 160)]
    private string $modelo;

    #[ORM\Column(type: 'integer')]
    private int $ordem;

    #[ORM\Column(type: 'boolean')]
    private bool $ligado;

    /** @var list<string> */
    #[ORM\Column(type: 'json')]
    private array $papeis;

    #[ORM\Column(type: 'datetime_immutable', nullable: true)]
    private ?\DateTimeImmutable $privacidadeConfirmadaEm = null;

    #[ORM\Column(type: 'datetime_immutable')]
    private \DateTimeImmutable $atualizadoEm;

    /**
     * @param list<string> $papeis
     */
    public function __construct(
        Usuario $usuario,
        ProvedorDoCatalogo $provedor,
        string $modelo,
        int $ordem,
        bool $ligado,
        array $papeis,
        ?\DateTimeImmutable $privacidadeConfirmadaEm = null,
    ) {
        $this->uuid = GeradorDeUuid::gerar();
        $this->usuario = $usuario;
        $this->provedor = $provedor;
        $this->modelo = $modelo;
        $this->ordem = $ordem;
        $this->ligado = $ligado;
        $this->papeis = $papeis;
        $this->privacidadeConfirmadaEm = $privacidadeConfirmadaEm;
        $this->atualizadoEm = new \DateTimeImmutable();
    }

    /**
     * @param list<string> $papeis
     */
    public function atualizar(
        string $modelo,
        int $ordem,
        bool $ligado,
        array $papeis,
        bool $confirmarPrivacidade,
    ): self {
        $this->modelo = $modelo;
        $this->ordem = $ordem;
        $this->ligado = $ligado;
        $this->papeis = $papeis;
        if ($confirmarPrivacidade && null === $this->privacidadeConfirmadaEm) {
            $this->privacidadeConfirmadaEm = new \DateTimeImmutable();
        }
        $this->atualizadoEm = new \DateTimeImmutable();

        return $this;
    }

    public function uuid(): string
    {
        return $this->uuid;
    }

    public function usuario(): Usuario
    {
        return $this->usuario;
    }

    public function provedor(): ProvedorDoCatalogo
    {
        return $this->provedor;
    }

    public function modelo(): string
    {
        return $this->modelo;
    }

    public function ordem(): int
    {
        return $this->ordem;
    }

    public function isLigado(): bool
    {
        return $this->ligado;
    }

    /** @return list<string> */
    public function papeis(): array
    {
        return $this->papeis;
    }

    public function privacidadeConfirmadaEm(): ?\DateTimeImmutable
    {
        return $this->privacidadeConfirmadaEm;
    }

    public function atualizadoEm(): \DateTimeImmutable
    {
        return $this->atualizadoEm;
    }
}
