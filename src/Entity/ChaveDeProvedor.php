<?php

declare(strict_types=1);

namespace App\Entity;

use App\Enum\EstadoDaChave;
use App\Repository\ChaveDeProvedorRepository;
use App\Support\GeradorDeUuid;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity(repositoryClass: ChaveDeProvedorRepository::class)]
#[ORM\Table(name: 'chave_provedor')]
#[ORM\Index(name: 'IDX_CHAVE_USUARIO_REMOVIDA', columns: ['usuario_id', 'removida_em'])]
class ChaveDeProvedor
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

    #[ORM\Column(type: 'string', length: 120)]
    private string $rotulo;

    #[ORM\Column(type: 'text')]
    private string $textoCifrado;

    #[ORM\Column(type: 'string', length: 64)]
    private string $nonce;

    #[ORM\Column(type: 'string', length: 32)]
    private string $idDaChaveMestra;

    #[ORM\Column(type: 'string', length: 4)]
    private string $ultimosQuatro;

    #[ORM\Column(type: 'string', length: 32, enumType: EstadoDaChave::class)]
    private EstadoDaChave $estado;

    #[ORM\Column(type: 'string', length: 255, nullable: true)]
    private ?string $ultimaMensagemVerificacao = null;

    #[ORM\Column(type: 'datetime_immutable', nullable: true)]
    private ?\DateTimeImmutable $verificadaEm = null;

    #[ORM\Column(type: 'datetime_immutable')]
    private \DateTimeImmutable $criadoEm;

    #[ORM\Column(type: 'datetime_immutable', nullable: true)]
    private ?\DateTimeImmutable $removidaEm = null;

    public function __construct(
        Usuario $usuario,
        ProvedorDoCatalogo $provedor,
        string $rotulo,
        string $textoCifrado,
        string $nonce,
        string $idDaChaveMestra,
        string $ultimosQuatro,
    ) {
        $this->uuid = GeradorDeUuid::gerar();
        $this->usuario = $usuario;
        $this->provedor = $provedor;
        $this->rotulo = trim($rotulo);
        $this->textoCifrado = $textoCifrado;
        $this->nonce = $nonce;
        $this->idDaChaveMestra = $idDaChaveMestra;
        $this->ultimosQuatro = $ultimosQuatro;
        $this->estado = EstadoDaChave::NAO_VERIFICADA;
        $this->criadoEm = new \DateTimeImmutable();
    }

    public function substituirSegredo(
        string $rotulo,
        string $textoCifrado,
        string $nonce,
        string $idDaChaveMestra,
        string $ultimosQuatro,
    ): self {
        $this->rotulo = trim($rotulo);
        $this->textoCifrado = $textoCifrado;
        $this->nonce = $nonce;
        $this->idDaChaveMestra = $idDaChaveMestra;
        $this->ultimosQuatro = $ultimosQuatro;
        $this->estado = EstadoDaChave::NAO_VERIFICADA;
        $this->ultimaMensagemVerificacao = null;
        $this->verificadaEm = null;
        $this->removidaEm = null;

        return $this;
    }

    public function recifrar(string $textoCifrado, string $nonce, string $idDaChaveMestra): self
    {
        $this->textoCifrado = $textoCifrado;
        $this->nonce = $nonce;
        $this->idDaChaveMestra = $idDaChaveMestra;

        return $this;
    }

    public function registrarVerificacao(
        EstadoDaChave $estado,
        string $mensagem,
        \DateTimeImmutable $verificadaEm,
    ): self {
        $this->estado = $estado;
        $this->ultimaMensagemVerificacao = $mensagem;
        $this->verificadaEm = $verificadaEm;

        return $this;
    }

    public function marcarComoRemovida(): self
    {
        $this->removidaEm = new \DateTimeImmutable();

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

    public function rotulo(): string
    {
        return $this->rotulo;
    }

    public function textoCifrado(): string
    {
        return $this->textoCifrado;
    }

    public function nonce(): string
    {
        return $this->nonce;
    }

    public function idDaChaveMestra(): string
    {
        return $this->idDaChaveMestra;
    }

    public function ultimosQuatro(): string
    {
        return $this->ultimosQuatro;
    }

    public function mascara(): string
    {
        return '••••'.$this->ultimosQuatro;
    }

    public function estado(): EstadoDaChave
    {
        return $this->estado;
    }

    public function ultimaMensagemVerificacao(): ?string
    {
        return $this->ultimaMensagemVerificacao;
    }

    public function verificadaEm(): ?\DateTimeImmutable
    {
        return $this->verificadaEm;
    }

    public function criadoEm(): \DateTimeImmutable
    {
        return $this->criadoEm;
    }

    public function removidaEm(): ?\DateTimeImmutable
    {
        return $this->removidaEm;
    }

    public function isRemovida(): bool
    {
        return null !== $this->removidaEm;
    }

    public function isPertenceAoUsuario(Usuario $usuario): bool
    {
        return $this->usuario->uuid() === $usuario->uuid();
    }

    public function isValida(): bool
    {
        return $this->estado->isValida();
    }
}
