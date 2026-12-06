<?php

declare(strict_types=1);

namespace App\Entity;

use App\Enum\FormatoDeProvedor;
use App\Enum\PlanoDeProvedor;
use App\Enum\PrivacidadeDeProvedor;
use App\Repository\ProvedorDoCatalogoRepository;
use App\Support\GeradorDeUuid;
use Doctrine\Common\Collections\ArrayCollection;
use Doctrine\Common\Collections\Collection;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity(repositoryClass: ProvedorDoCatalogoRepository::class)]
#[ORM\Table(name: 'provedor_catalogo')]
#[ORM\UniqueConstraint(name: 'UNIQ_PROVEDOR_CATALOGO_SLUG', fields: ['slug'])]
class ProvedorDoCatalogo
{
    #[ORM\Id]
    #[ORM\Column(type: 'string', length: 36)]
    private string $uuid;

    #[ORM\Column(type: 'string', length: 64, unique: true)]
    private string $slug;

    #[ORM\Column(type: 'string', length: 120)]
    private string $nome;

    #[ORM\Column(type: 'string', length: 255)]
    private string $urlCadastro;

    #[ORM\Column(type: 'string', length: 255)]
    private string $urlChaves;

    #[ORM\Column(type: 'string', length: 255)]
    private string $urlDocumentacao;

    #[ORM\Column(type: 'string', length: 255)]
    private string $urlBaseApi;

    #[ORM\Column(type: 'string', length: 32, enumType: FormatoDeProvedor::class)]
    private FormatoDeProvedor $formato;

    #[ORM\Column(type: 'string', length: 32, enumType: PlanoDeProvedor::class)]
    private PlanoDeProvedor $plano;

    #[ORM\Column(type: 'string', length: 255)]
    private string $limitesResumo;

    #[ORM\Column(type: 'string', length: 80)]
    private string $resetDeCota;

    #[ORM\Column(type: 'string', length: 32, enumType: PrivacidadeDeProvedor::class)]
    private PrivacidadeDeProvedor $privacidade;

    #[ORM\Column(type: 'boolean')]
    private bool $exigeCartao;

    #[ORM\Column(type: 'boolean')]
    private bool $exigeTelefone;

    #[ORM\Column(type: 'integer')]
    private int $qualidadeParaCodigo;

    #[ORM\Column(type: 'string', length: 180, nullable: true)]
    private ?string $padraoDaChave;

    #[ORM\Column(type: 'text')]
    private string $notas;

    /** @var list<string> */
    #[ORM\Column(type: 'json')]
    private array $passoAPasso = [];

    #[ORM\Column(type: 'datetime_immutable')]
    private \DateTimeImmutable $verificadoEm;

    #[ORM\Column(type: 'boolean')]
    private bool $ativo;

    /** @var Collection<int, ModeloDoCatalogo> */
    #[ORM\OneToMany(targetEntity: ModeloDoCatalogo::class, mappedBy: 'provedor', cascade: ['persist', 'remove'], orphanRemoval: true)]
    private Collection $modelos;

    /**
     * @param list<string> $passoAPasso
     */
    public function __construct(
        string $slug,
        string $nome,
        string $urlCadastro,
        string $urlChaves,
        string $urlDocumentacao,
        string $urlBaseApi,
        FormatoDeProvedor $formato,
        PlanoDeProvedor $plano,
        string $limitesResumo,
        string $resetDeCota,
        PrivacidadeDeProvedor $privacidade,
        bool $exigeCartao,
        bool $exigeTelefone,
        int $qualidadeParaCodigo,
        ?string $padraoDaChave,
        string $notas,
        array $passoAPasso,
        \DateTimeImmutable $verificadoEm,
        bool $ativo = true,
    ) {
        $this->uuid = GeradorDeUuid::gerar();
        $this->slug = mb_strtolower(trim($slug));
        $this->nome = $nome;
        $this->urlCadastro = $urlCadastro;
        $this->urlChaves = $urlChaves;
        $this->urlDocumentacao = $urlDocumentacao;
        $this->urlBaseApi = $urlBaseApi;
        $this->formato = $formato;
        $this->plano = $plano;
        $this->limitesResumo = $limitesResumo;
        $this->resetDeCota = $resetDeCota;
        $this->privacidade = $privacidade;
        $this->exigeCartao = $exigeCartao;
        $this->exigeTelefone = $exigeTelefone;
        $this->qualidadeParaCodigo = $qualidadeParaCodigo;
        $this->padraoDaChave = $padraoDaChave;
        $this->notas = $notas;
        $this->passoAPasso = $passoAPasso;
        $this->verificadoEm = $verificadoEm;
        $this->ativo = $ativo;
        $this->modelos = new ArrayCollection();
    }

    /**
     * @param list<string> $passoAPasso
     */
    public function atualizarDados(
        string $nome,
        string $urlCadastro,
        string $urlChaves,
        string $urlDocumentacao,
        string $urlBaseApi,
        FormatoDeProvedor $formato,
        PlanoDeProvedor $plano,
        string $limitesResumo,
        string $resetDeCota,
        PrivacidadeDeProvedor $privacidade,
        bool $exigeCartao,
        bool $exigeTelefone,
        int $qualidadeParaCodigo,
        ?string $padraoDaChave,
        string $notas,
        array $passoAPasso,
        \DateTimeImmutable $verificadoEm,
        bool $ativo,
    ): self {
        $this->nome = $nome;
        $this->urlCadastro = $urlCadastro;
        $this->urlChaves = $urlChaves;
        $this->urlDocumentacao = $urlDocumentacao;
        $this->urlBaseApi = $urlBaseApi;
        $this->formato = $formato;
        $this->plano = $plano;
        $this->limitesResumo = $limitesResumo;
        $this->resetDeCota = $resetDeCota;
        $this->privacidade = $privacidade;
        $this->exigeCartao = $exigeCartao;
        $this->exigeTelefone = $exigeTelefone;
        $this->qualidadeParaCodigo = $qualidadeParaCodigo;
        $this->padraoDaChave = $padraoDaChave;
        $this->notas = $notas;
        $this->passoAPasso = $passoAPasso;
        $this->verificadoEm = $verificadoEm;
        $this->ativo = $ativo;

        return $this;
    }

    public function limparModelos(): self
    {
        $this->modelos->clear();

        return $this;
    }

    public function adicionarModelo(ModeloDoCatalogo $modelo): self
    {
        if (!$this->modelos->contains($modelo)) {
            $this->modelos->add($modelo);
        }

        return $this;
    }

    public function uuid(): string
    {
        return $this->uuid;
    }

    public function slug(): string
    {
        return $this->slug;
    }

    public function nome(): string
    {
        return $this->nome;
    }

    public function urlCadastro(): string
    {
        return $this->urlCadastro;
    }

    public function urlChaves(): string
    {
        return $this->urlChaves;
    }

    public function urlDocumentacao(): string
    {
        return $this->urlDocumentacao;
    }

    public function urlBaseApi(): string
    {
        return $this->urlBaseApi;
    }

    public function formato(): FormatoDeProvedor
    {
        return $this->formato;
    }

    public function plano(): PlanoDeProvedor
    {
        return $this->plano;
    }

    public function limitesResumo(): string
    {
        return $this->limitesResumo;
    }

    public function resetDeCota(): string
    {
        return $this->resetDeCota;
    }

    public function privacidade(): PrivacidadeDeProvedor
    {
        return $this->privacidade;
    }

    public function isExigeCartao(): bool
    {
        return $this->exigeCartao;
    }

    public function isExigeTelefone(): bool
    {
        return $this->exigeTelefone;
    }

    public function isPodeTreinar(): bool
    {
        return $this->privacidade->isPodeTreinar();
    }

    public function qualidadeParaCodigo(): int
    {
        return $this->qualidadeParaCodigo;
    }

    public function padraoDaChave(): ?string
    {
        return $this->padraoDaChave;
    }

    public function notas(): string
    {
        return $this->notas;
    }

    /** @return list<string> */
    public function passoAPasso(): array
    {
        return $this->passoAPasso;
    }

    public function verificadoEm(): \DateTimeImmutable
    {
        return $this->verificadoEm;
    }

    public function isAtivo(): bool
    {
        return $this->ativo;
    }

    /** @return Collection<int, ModeloDoCatalogo> */
    public function modelos(): Collection
    {
        return $this->modelos;
    }

    public function modeloPadrao(): ?ModeloDoCatalogo
    {
        $primeiro = $this->modelos->first();

        return $primeiro instanceof ModeloDoCatalogo ? $primeiro : null;
    }
}
