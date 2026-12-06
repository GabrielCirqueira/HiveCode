<?php

declare(strict_types=1);

namespace App\Entity;

use App\Repository\EventoDeSessaoRepository;
use App\Support\GeradorDeUuid;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity(repositoryClass: EventoDeSessaoRepository::class)]
#[ORM\Table(name: 'evento_de_sessao')]
#[ORM\UniqueConstraint(name: 'UNIQ_EVENTO_SESSAO_SEQUENCIA', fields: ['sessao', 'sequencia'])]
#[ORM\Index(name: 'IDX_EVENTO_SESSAO_TIPO', columns: ['tipo'])]
class EventoDeSessao
{
    #[ORM\Id]
    #[ORM\Column(type: 'string', length: 36)]
    private string $uuid;

    #[ORM\ManyToOne(targetEntity: SessaoRemota::class)]
    #[ORM\JoinColumn(name: 'sessao_uuid', referencedColumnName: 'uuid', nullable: false, onDelete: 'CASCADE')]
    private SessaoRemota $sessao;

    #[ORM\Column(type: 'integer')]
    private int $sequencia;

    #[ORM\Column(type: 'datetime_immutable')]
    private \DateTimeImmutable $instante;

    #[ORM\Column(type: 'string', length: 40)]
    private string $tipo;

    /** @var array<string, mixed> */
    #[ORM\Column(type: 'json')]
    private array $dados;

    #[ORM\Column(type: 'integer')]
    private int $bytes;

    /**
     * @param array<string, mixed> $dados
     */
    public function __construct(
        SessaoRemota $sessao,
        int $sequencia,
        \DateTimeImmutable $instante,
        string $tipo,
        array $dados,
        int $bytes,
    ) {
        $this->uuid = GeradorDeUuid::gerar();
        $this->sessao = $sessao;
        $this->sequencia = $sequencia;
        $this->instante = $instante;
        $this->tipo = $tipo;
        $this->dados = $dados;
        $this->bytes = $bytes;
    }

    public function uuid(): string
    {
        return $this->uuid;
    }

    public function sessao(): SessaoRemota
    {
        return $this->sessao;
    }

    public function sequencia(): int
    {
        return $this->sequencia;
    }

    public function instante(): \DateTimeImmutable
    {
        return $this->instante;
    }

    public function tipo(): string
    {
        return $this->tipo;
    }

    /**
     * @return array<string, mixed>
     */
    public function dados(): array
    {
        return $this->dados;
    }

    public function bytes(): int
    {
        return $this->bytes;
    }
}
