<?php

declare(strict_types=1);

namespace App\Entity;

use App\Repository\TokenDeVinculacaoRepository;
use App\Support\GeradorDeUuid;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity(repositoryClass: TokenDeVinculacaoRepository::class)]
#[ORM\Table(name: 'token_vinculacao')]
#[ORM\UniqueConstraint(name: 'UNIQ_TOKEN_VINCULACAO_HASH', fields: ['hashDoToken'])]
#[ORM\Index(name: 'IDX_TOKEN_VINCULACAO_USUARIO', columns: ['usuario_id', 'expira_em'])]
class TokenDeVinculacao
{
    #[ORM\Id]
    #[ORM\Column(type: 'string', length: 36)]
    private string $uuid;

    #[ORM\ManyToOne(targetEntity: Usuario::class)]
    #[ORM\JoinColumn(name: 'usuario_id', referencedColumnName: 'id', nullable: false, onDelete: 'CASCADE')]
    private Usuario $usuario;

    #[ORM\Column(type: 'string', length: 64, unique: true)]
    private string $hashDoToken;

    #[ORM\Column(type: 'datetime_immutable')]
    private \DateTimeImmutable $expiraEm;

    #[ORM\Column(type: 'datetime_immutable', nullable: true)]
    private ?\DateTimeImmutable $usadoEm = null;

    #[ORM\Column(type: 'datetime_immutable')]
    private \DateTimeImmutable $criadoEm;

    #[ORM\Column(type: 'string', length: 64)]
    private string $ipDeCriacao;

    public function __construct(
        Usuario $usuario,
        string $hashDoToken,
        \DateTimeImmutable $expiraEm,
        string $ipDeCriacao,
    ) {
        $this->uuid = GeradorDeUuid::gerar();
        $this->usuario = $usuario;
        $this->hashDoToken = $hashDoToken;
        $this->expiraEm = $expiraEm;
        $this->criadoEm = new \DateTimeImmutable();
        $this->ipDeCriacao = mb_substr(trim($ipDeCriacao), 0, 64);
    }

    public function marcarComoUsado(?\DateTimeImmutable $instante = null): self
    {
        $this->usadoEm = $instante ?? new \DateTimeImmutable();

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

    public function hashDoToken(): string
    {
        return $this->hashDoToken;
    }

    public function expiraEm(): \DateTimeImmutable
    {
        return $this->expiraEm;
    }

    public function usadoEm(): ?\DateTimeImmutable
    {
        return $this->usadoEm;
    }

    public function criadoEm(): \DateTimeImmutable
    {
        return $this->criadoEm;
    }

    public function ipDeCriacao(): string
    {
        return $this->ipDeCriacao;
    }

    public function isUsado(): bool
    {
        return null !== $this->usadoEm;
    }

    public function isExpirado(?\DateTimeImmutable $agora = null): bool
    {
        $referencia = $agora ?? new \DateTimeImmutable();

        return $this->expiraEm <= $referencia;
    }

    public function isValido(?\DateTimeImmutable $agora = null): bool
    {
        return !$this->isUsado() && !$this->isExpirado($agora);
    }
}
