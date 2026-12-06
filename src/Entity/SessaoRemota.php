<?php

declare(strict_types=1);

namespace App\Entity;

use App\Enum\EstadoDaSessaoRemota;
use App\Enum\OrigemDaSessao;
use App\Repository\SessaoRemotaRepository;
use App\Support\GeradorDeUuid;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity(repositoryClass: SessaoRemotaRepository::class)]
#[ORM\Table(name: 'sessao_remota')]
#[ORM\UniqueConstraint(name: 'UNIQ_SESSAO_DISPOSITIVO_LOCAL', fields: ['dispositivo', 'idLocal'])]
#[ORM\Index(name: 'IDX_SESSAO_USUARIO_INICIO', columns: ['usuario_id', 'iniciada_em'])]
class SessaoRemota
{
    #[ORM\Id]
    #[ORM\Column(type: 'string', length: 36)]
    private string $uuid;

    #[ORM\ManyToOne(targetEntity: Usuario::class)]
    #[ORM\JoinColumn(name: 'usuario_id', referencedColumnName: 'id', nullable: false, onDelete: 'CASCADE')]
    private Usuario $usuario;

    #[ORM\ManyToOne(targetEntity: Dispositivo::class)]
    #[ORM\JoinColumn(name: 'dispositivo_uuid', referencedColumnName: 'uuid', nullable: false, onDelete: 'CASCADE')]
    private Dispositivo $dispositivo;

    #[ORM\Column(type: 'string', length: 80)]
    private string $idLocal;

    #[ORM\Column(type: 'string', length: 180, nullable: true)]
    private ?string $titulo = null;

    #[ORM\Column(type: 'string', length: 180, nullable: true)]
    private ?string $projeto = null;

    #[ORM\Column(type: 'datetime_immutable')]
    private \DateTimeImmutable $iniciadaEm;

    #[ORM\Column(type: 'datetime_immutable', nullable: true)]
    private ?\DateTimeImmutable $encerradaEm = null;

    #[ORM\Column(type: 'string', length: 16, enumType: EstadoDaSessaoRemota::class)]
    private EstadoDaSessaoRemota $estado;

    /** @var list<string> */
    #[ORM\Column(type: 'json')]
    private array $provedoresUsados = [];

    #[ORM\Column(type: 'integer')]
    private int $totalDeEventos = 0;

    #[ORM\Column(type: 'integer')]
    private int $tokens = 0;

    #[ORM\Column(type: 'integer')]
    private int $bytesArmazenados = 0;

    #[ORM\Column(type: 'integer')]
    private int $mensagens = 0;

    #[ORM\Column(type: 'integer')]
    private int $ferramentas = 0;

    #[ORM\Column(type: 'integer')]
    private int $erros = 0;

    #[ORM\Column(type: 'datetime_immutable', nullable: true)]
    private ?\DateTimeImmutable $ultimoEventoEm = null;

    #[ORM\Column(type: 'string', length: 16, enumType: OrigemDaSessao::class)]
    private OrigemDaSessao $origem;

    public function __construct(Dispositivo $dispositivo, string $idLocal, OrigemDaSessao $origem)
    {
        $this->uuid = GeradorDeUuid::gerar();
        $this->usuario = $dispositivo->usuario();
        $this->dispositivo = $dispositivo;
        $this->idLocal = $idLocal;
        $this->iniciadaEm = new \DateTimeImmutable();
        $this->estado = EstadoDaSessaoRemota::ATIVA;
        $this->origem = $origem;
    }

    /**
     * @param array<string, mixed> $dados
     */
    public function incorporarEvento(string $tipo, array $dados, int $bytes): void
    {
        $this->totalDeEventos++;
        $this->bytesArmazenados += $bytes;
        $this->ultimoEventoEm = new \DateTimeImmutable();
        $this->contabilizar($tipo);
        $this->absorverTitulo($tipo, $dados);
        $this->absorverProvedor($tipo, $dados);
        $this->absorverTokens($tipo, $dados);
    }

    public function atualizarMetadados(
        ?string $titulo,
        ?string $projeto,
        ?\DateTimeImmutable $encerradaEm,
        ?EstadoDaSessaoRemota $estado,
    ): void {
        if (null !== $titulo && '' !== trim($titulo)) {
            $this->titulo = mb_substr(trim($titulo), 0, 180);
        }
        if (null !== $projeto && '' !== trim($projeto)) {
            $this->projeto = mb_substr(trim($projeto), 0, 180);
        }
        if (null !== $encerradaEm) {
            $this->encerradaEm = $encerradaEm;
            if ($this->estado->isAtiva()) {
                $this->estado = EstadoDaSessaoRemota::ENCERRADA;
            }
        }
        if (null !== $estado) {
            $this->estado = $estado;
        }
    }

    public function definirOrigem(OrigemDaSessao $origem): void
    {
        $this->origem = $origem;
    }

    public function definirProjetoSeVazio(?string $projeto): void
    {
        if (null === $this->projeto && null !== $projeto && '' !== trim($projeto)) {
            $this->projeto = mb_substr(trim($projeto), 0, 180);
        }
    }

    public function isAtiva(): bool
    {
        return $this->estado->isAtiva();
    }

    public function temErro(): bool
    {
        return $this->erros > 0;
    }

    public function isAoVivo(\DateTimeImmutable $agora): bool
    {
        if (!$this->estado->isAtiva() || null === $this->ultimoEventoEm) {
            return false;
        }

        return $agora->getTimestamp() - $this->ultimoEventoEm->getTimestamp() <= 30;
    }

    public function uuid(): string
    {
        return $this->uuid;
    }

    public function usuario(): Usuario
    {
        return $this->usuario;
    }

    public function dispositivo(): Dispositivo
    {
        return $this->dispositivo;
    }

    public function idLocal(): string
    {
        return $this->idLocal;
    }

    public function titulo(): ?string
    {
        return $this->titulo;
    }

    public function projeto(): ?string
    {
        return $this->projeto;
    }

    public function iniciadaEm(): \DateTimeImmutable
    {
        return $this->iniciadaEm;
    }

    public function encerradaEm(): ?\DateTimeImmutable
    {
        return $this->encerradaEm;
    }

    public function estado(): EstadoDaSessaoRemota
    {
        return $this->estado;
    }

    /**
     * @return list<string>
     */
    public function provedoresUsados(): array
    {
        return $this->provedoresUsados;
    }

    public function totalDeEventos(): int
    {
        return $this->totalDeEventos;
    }

    public function tokens(): int
    {
        return $this->tokens;
    }

    public function bytesArmazenados(): int
    {
        return $this->bytesArmazenados;
    }

    public function mensagens(): int
    {
        return $this->mensagens;
    }

    public function ferramentas(): int
    {
        return $this->ferramentas;
    }

    public function erros(): int
    {
        return $this->erros;
    }

    public function ultimoEventoEm(): ?\DateTimeImmutable
    {
        return $this->ultimoEventoEm;
    }

    public function origem(): OrigemDaSessao
    {
        return $this->origem;
    }

    private function contabilizar(string $tipo): void
    {
        if ('mensagem_do_usuario' === $tipo || 'resposta_do_assistente' === $tipo) {
            $this->mensagens++;
        }
        if ('ferramenta_concluida' === $tipo) {
            $this->ferramentas++;
        }
        if ('erro_ocorrido' === $tipo) {
            $this->erros++;
        }
    }

    /**
     * @param array<string, mixed> $dados
     */
    private function absorverTitulo(string $tipo, array $dados): void
    {
        if (null !== $this->titulo || 'mensagem_do_usuario' !== $tipo) {
            return;
        }
        $texto = $dados['texto'] ?? null;
        if (is_string($texto) && '' !== trim($texto)) {
            $this->titulo = mb_substr(trim($texto), 0, 180);
        }
    }

    /**
     * @param array<string, mixed> $dados
     */
    private function absorverProvedor(string $tipo, array $dados): void
    {
        $bruto = match ($tipo) {
            'provedor_trocado' => $dados['para'] ?? null,
            'uso_de_tokens' => $dados['provedorId'] ?? null,
            default => null,
        };
        if (!is_string($bruto) || '' === trim($bruto)) {
            return;
        }
        $nome = mb_substr(trim($bruto), 0, 80);
        if (!in_array($nome, $this->provedoresUsados, true)) {
            $this->provedoresUsados[] = $nome;
        }
    }

    /**
     * @param array<string, mixed> $dados
     */
    private function absorverTokens(string $tipo, array $dados): void
    {
        if ('uso_de_tokens' !== $tipo) {
            return;
        }
        $entrada = is_int($dados['entrada'] ?? null) ? $dados['entrada'] : 0;
        $saida = is_int($dados['saida'] ?? null) ? $dados['saida'] : 0;
        $this->tokens += $entrada + $saida;
    }
}
