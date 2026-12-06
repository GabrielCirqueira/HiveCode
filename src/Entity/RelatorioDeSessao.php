<?php

declare(strict_types=1);

namespace App\Entity;

use App\Enum\CausaDoRelatorio;
use App\Enum\EstadoDoRelatorio;
use App\Repository\RelatorioDeSessaoRepository;
use App\Support\GeradorDeUuid;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity(repositoryClass: RelatorioDeSessaoRepository::class)]
#[ORM\Table(name: 'relatorio_de_sessao')]
#[ORM\UniqueConstraint(name: 'UNIQ_RELATORIO_SESSAO', fields: ['sessao'])]
#[ORM\Index(name: 'IDX_RELATORIO_USUARIO_CRIADO', columns: ['usuario_id', 'criado_em'])]
class RelatorioDeSessao
{
    #[ORM\Id]
    #[ORM\Column(type: 'string', length: 36)]
    private string $uuid;

    #[ORM\ManyToOne(targetEntity: Usuario::class)]
    #[ORM\JoinColumn(name: 'usuario_id', referencedColumnName: 'id', nullable: false, onDelete: 'CASCADE')]
    private Usuario $usuario;

    #[ORM\OneToOne(targetEntity: SessaoRemota::class)]
    #[ORM\JoinColumn(name: 'sessao_uuid', referencedColumnName: 'uuid', nullable: false, onDelete: 'CASCADE')]
    private SessaoRemota $sessao;

    #[ORM\Column(type: 'string', length: 180)]
    private string $titulo;

    #[ORM\Column(type: 'text', nullable: true)]
    private ?string $nota = null;

    #[ORM\Column(type: 'string', length: 20, enumType: EstadoDoRelatorio::class)]
    private EstadoDoRelatorio $estado;

    #[ORM\Column(type: 'string', length: 20, enumType: CausaDoRelatorio::class, nullable: true)]
    private ?CausaDoRelatorio $causa = null;

    #[ORM\Column(type: 'integer', nullable: true)]
    private ?int $eventoEmFoco = null;

    /** @var array<string, mixed> */
    #[ORM\Column(type: 'json')]
    private array $resumo = [];

    #[ORM\Column(type: 'datetime_immutable')]
    private \DateTimeImmutable $criadoEm;

    #[ORM\Column(type: 'datetime_immutable', nullable: true)]
    private ?\DateTimeImmutable $resolvidoEm = null;

    public function __construct(SessaoRemota $sessao, string $titulo)
    {
        $this->uuid = GeradorDeUuid::gerar();
        $this->usuario = $sessao->usuario();
        $this->sessao = $sessao;
        $this->titulo = mb_substr(trim($titulo), 0, 180);
        $this->estado = EstadoDoRelatorio::NOVO;
        $this->criadoEm = new \DateTimeImmutable();
    }

    public function uuid(): string
    {
        return $this->uuid;
    }

    public function usuario(): Usuario
    {
        return $this->usuario;
    }

    public function sessao(): SessaoRemota
    {
        return $this->sessao;
    }

    public function titulo(): string
    {
        return $this->titulo;
    }

    public function nota(): ?string
    {
        return $this->nota;
    }

    public function definirNota(?string $nota): void
    {
        $this->nota = null === $nota || '' === trim($nota) ? null : trim($nota);
    }

    public function estado(): EstadoDoRelatorio
    {
        return $this->estado;
    }

    public function causa(): ?CausaDoRelatorio
    {
        return $this->causa;
    }

    public function eventoEmFoco(): ?int
    {
        return $this->eventoEmFoco;
    }

    /**
     * @param array<string, mixed> $resumo
     */
    public function atualizarResumo(array $resumo, ?int $eventoEmFoco): void
    {
        $this->resumo = $resumo;
        $this->eventoEmFoco = $eventoEmFoco;
    }

    /**
     * @return array<string, mixed>
     */
    public function resumo(): array
    {
        return $this->resumo;
    }

    public function criadoEm(): \DateTimeImmutable
    {
        return $this->criadoEm;
    }

    public function resolvidoEm(): ?\DateTimeImmutable
    {
        return $this->resolvidoEm;
    }

    public function mudarEstado(EstadoDoRelatorio $estado, ?CausaDoRelatorio $causa): void
    {
        $this->estado = $estado;
        if (null !== $causa) {
            $this->causa = $causa;
        }
        $fechado = EstadoDoRelatorio::CORRIGIDO === $estado || EstadoDoRelatorio::DESCARTADO === $estado;
        $this->resolvidoEm = $fechado ? new \DateTimeImmutable() : null;
    }
}
