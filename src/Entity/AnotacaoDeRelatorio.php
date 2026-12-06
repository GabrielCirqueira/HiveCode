<?php

declare(strict_types=1);

namespace App\Entity;

use App\Repository\AnotacaoDeRelatorioRepository;
use App\Support\GeradorDeUuid;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity(repositoryClass: AnotacaoDeRelatorioRepository::class)]
#[ORM\Table(name: 'anotacao_de_relatorio')]
#[ORM\Index(name: 'IDX_ANOTACAO_RELATORIO', columns: ['relatorio_uuid'])]
class AnotacaoDeRelatorio
{
    #[ORM\Id]
    #[ORM\Column(type: 'string', length: 36)]
    private string $uuid;

    #[ORM\ManyToOne(targetEntity: RelatorioDeSessao::class)]
    #[ORM\JoinColumn(name: 'relatorio_uuid', referencedColumnName: 'uuid', nullable: false, onDelete: 'CASCADE')]
    private RelatorioDeSessao $relatorio;

    #[ORM\Column(type: 'integer', nullable: true)]
    private ?int $sequenciaDoEvento = null;

    #[ORM\Column(type: 'text')]
    private string $texto;

    #[ORM\Column(type: 'datetime_immutable')]
    private \DateTimeImmutable $criadoEm;

    public function __construct(RelatorioDeSessao $relatorio, string $texto, ?int $sequenciaDoEvento)
    {
        $this->uuid = GeradorDeUuid::gerar();
        $this->relatorio = $relatorio;
        $this->texto = trim($texto);
        $this->sequenciaDoEvento = $sequenciaDoEvento;
        $this->criadoEm = new \DateTimeImmutable();
    }

    public function uuid(): string
    {
        return $this->uuid;
    }

    public function relatorio(): RelatorioDeSessao
    {
        return $this->relatorio;
    }

    public function sequenciaDoEvento(): ?int
    {
        return $this->sequenciaDoEvento;
    }

    public function texto(): string
    {
        return $this->texto;
    }

    public function criadoEm(): \DateTimeImmutable
    {
        return $this->criadoEm;
    }
}
