<?php

declare(strict_types=1);

namespace App\Entity;

use App\Repository\ModeloDoCatalogoRepository;
use App\Support\GeradorDeUuid;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity(repositoryClass: ModeloDoCatalogoRepository::class)]
#[ORM\Table(name: 'modelo_catalogo')]
class ModeloDoCatalogo
{
    #[ORM\Id]
    #[ORM\Column(type: 'string', length: 36)]
    private string $uuid;

    #[ORM\ManyToOne(targetEntity: ProvedorDoCatalogo::class, inversedBy: 'modelos')]
    #[ORM\JoinColumn(name: 'provedor_uuid', referencedColumnName: 'uuid', nullable: false, onDelete: 'CASCADE')]
    private ProvedorDoCatalogo $provedor;

    #[ORM\Column(type: 'string', length: 160)]
    private string $idDoModelo;

    #[ORM\Column(type: 'string', length: 160)]
    private string $nome;

    #[ORM\Column(type: 'integer')]
    private int $contexto;

    #[ORM\Column(type: 'boolean')]
    private bool $suportaFerramentas;

    #[ORM\Column(type: 'boolean')]
    private bool $gratis;

    #[ORM\Column(type: 'float', nullable: true)]
    private ?float $precoEntradaPorMilhao;

    #[ORM\Column(type: 'float', nullable: true)]
    private ?float $precoSaidaPorMilhao;

    #[ORM\Column(type: 'float', nullable: true)]
    private ?float $notaDeCodigo;

    #[ORM\Column(type: 'string', length: 180, nullable: true)]
    private ?string $fonteDaNota;

    public function __construct(
        ProvedorDoCatalogo $provedor,
        string $idDoModelo,
        string $nome,
        int $contexto,
        bool $suportaFerramentas,
        bool $gratis,
        ?float $precoEntradaPorMilhao,
        ?float $precoSaidaPorMilhao,
        ?float $notaDeCodigo,
        ?string $fonteDaNota,
    ) {
        $this->uuid = GeradorDeUuid::gerar();
        $this->provedor = $provedor;
        $this->idDoModelo = $idDoModelo;
        $this->nome = $nome;
        $this->contexto = $contexto;
        $this->suportaFerramentas = $suportaFerramentas;
        $this->gratis = $gratis;
        $this->precoEntradaPorMilhao = $precoEntradaPorMilhao;
        $this->precoSaidaPorMilhao = $precoSaidaPorMilhao;
        $this->notaDeCodigo = $notaDeCodigo;
        $this->fonteDaNota = $fonteDaNota;
    }

    public function uuid(): string
    {
        return $this->uuid;
    }

    public function provedor(): ProvedorDoCatalogo
    {
        return $this->provedor;
    }

    public function idDoModelo(): string
    {
        return $this->idDoModelo;
    }

    public function nome(): string
    {
        return $this->nome;
    }

    public function contexto(): int
    {
        return $this->contexto;
    }

    public function isSuportaFerramentas(): bool
    {
        return $this->suportaFerramentas;
    }

    public function isGratis(): bool
    {
        return $this->gratis;
    }

    public function precoEntradaPorMilhao(): ?float
    {
        return $this->precoEntradaPorMilhao;
    }

    public function precoSaidaPorMilhao(): ?float
    {
        return $this->precoSaidaPorMilhao;
    }

    public function notaDeCodigo(): ?float
    {
        return $this->notaDeCodigo;
    }

    public function fonteDaNota(): ?string
    {
        return $this->fonteDaNota;
    }
}
