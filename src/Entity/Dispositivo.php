<?php

declare(strict_types=1);

namespace App\Entity;

use App\Repository\DispositivoRepository;
use App\Support\GeradorDeUuid;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Security\Core\User\UserInterface;

#[ORM\Entity(repositoryClass: DispositivoRepository::class)]
#[ORM\Table(name: 'dispositivo')]
#[ORM\UniqueConstraint(name: 'UNIQ_DISPOSITIVO_HASH_CREDENCIAL', fields: ['hashDaCredencial'])]
#[ORM\Index(name: 'IDX_DISPOSITIVO_USUARIO_REVOGADO', columns: ['usuario_id', 'revogado_em'])]
class Dispositivo implements UserInterface
{
    private const int INTERVALO_MINIMO_ATUALIZACAO_SEGUNDOS = 60;
    private const int DIAS_EXPIRACAO_INATIVIDADE = 90;
    private const int DIAS_AVISO_INATIVIDADE = 60;

    #[ORM\Id]
    #[ORM\Column(type: 'string', length: 36)]
    private string $uuid;

    #[ORM\ManyToOne(targetEntity: Usuario::class)]
    #[ORM\JoinColumn(name: 'usuario_id', referencedColumnName: 'id', nullable: false, onDelete: 'CASCADE')]
    private Usuario $usuario;

    #[ORM\Column(type: 'string', length: 120)]
    private string $nome;

    #[ORM\Column(type: 'string', length: 80)]
    private string $sistema;

    #[ORM\Column(type: 'string', length: 32)]
    private string $versaoDoCli;

    #[ORM\Column(type: 'string', length: 64, unique: true)]
    private string $hashDaCredencial;

    #[ORM\Column(type: 'string', length: 12)]
    private string $prefixoVisivel;

    #[ORM\Column(type: 'datetime_immutable', nullable: true)]
    private ?\DateTimeImmutable $ultimoAcessoEm = null;

    #[ORM\Column(type: 'string', length: 64, nullable: true)]
    private ?string $ultimoIp = null;

    #[ORM\Column(type: 'datetime_immutable')]
    private \DateTimeImmutable $criadoEm;

    #[ORM\Column(type: 'datetime_immutable', nullable: true)]
    private ?\DateTimeImmutable $revogadoEm = null;

    public function __construct(
        Usuario $usuario,
        string $nome,
        string $sistema,
        string $versaoDoCli,
        string $hashDaCredencial,
        string $prefixoVisivel,
        ?string $ipInicial = null,
    ) {
        $agora = new \DateTimeImmutable();
        $this->uuid = GeradorDeUuid::gerar();
        $this->usuario = $usuario;
        $this->nome = mb_substr(trim($nome), 0, 120);
        $this->sistema = mb_substr(trim($sistema), 0, 80);
        $this->versaoDoCli = mb_substr(trim($versaoDoCli), 0, 32);
        $this->hashDaCredencial = $hashDaCredencial;
        $this->prefixoVisivel = mb_substr($prefixoVisivel, 0, 12);
        $this->criadoEm = $agora;
        $this->ultimoAcessoEm = $agora;
        $this->ultimoIp = null !== $ipInicial ? mb_substr(trim($ipInicial), 0, 64) : null;
    }

    public function renomear(string $novoNome): self
    {
        $this->nome = mb_substr(trim($novoNome), 0, 120);

        return $this;
    }

    public function registrarAcesso(
        string $ip,
        ?string $versaoDoCli,
        \DateTimeImmutable $agora,
    ): self {
        $this->ultimoAcessoEm = $agora;
        $this->ultimoIp = mb_substr(trim($ip), 0, 64);
        if (null !== $versaoDoCli && '' !== trim($versaoDoCli)) {
            $this->versaoDoCli = mb_substr(trim($versaoDoCli), 0, 32);
        }

        return $this;
    }

    public function revogar(?\DateTimeImmutable $agora = null): self
    {
        $this->revogadoEm = $agora ?? new \DateTimeImmutable();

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

    public function nome(): string
    {
        return $this->nome;
    }

    public function sistema(): string
    {
        return $this->sistema;
    }

    public function versaoDoCli(): string
    {
        return $this->versaoDoCli;
    }

    public function hashDaCredencial(): string
    {
        return $this->hashDaCredencial;
    }

    public function prefixoVisivel(): string
    {
        return $this->prefixoVisivel;
    }

    public function ultimoAcessoEm(): ?\DateTimeImmutable
    {
        return $this->ultimoAcessoEm;
    }

    public function ultimoIp(): ?string
    {
        return $this->ultimoIp;
    }

    public function criadoEm(): \DateTimeImmutable
    {
        return $this->criadoEm;
    }

    public function revogadoEm(): ?\DateTimeImmutable
    {
        return $this->revogadoEm;
    }

    public function isRevogado(): bool
    {
        return null !== $this->revogadoEm;
    }

    public function isPertenceAoUsuario(Usuario $usuario): bool
    {
        return $this->usuario->uuid() === $usuario->uuid();
    }

    public function isDeveAtualizarUltimoAcesso(\DateTimeImmutable $agora): bool
    {
        if (null === $this->ultimoAcessoEm) {
            return true;
        }

        return ($agora->getTimestamp() - $this->ultimoAcessoEm->getTimestamp()) >= self::INTERVALO_MINIMO_ATUALIZACAO_SEGUNDOS;
    }

    public function isExpiradoPorInatividade(\DateTimeImmutable $agora): bool
    {
        $referencia = $this->ultimoAcessoEm ?? $this->criadoEm;
        $limite = $referencia->modify('+'.self::DIAS_EXPIRACAO_INATIVIDADE.' days');

        return $agora > $limite;
    }

    public function isInativoHaMaisDeSessentaDias(\DateTimeImmutable $agora): bool
    {
        $referencia = $this->ultimoAcessoEm ?? $this->criadoEm;
        $limite = $referencia->modify('+'.self::DIAS_AVISO_INATIVIDADE.' days');

        return $agora > $limite;
    }

    /** @return list<string> */
    public function getRoles(): array
    {
        return ['ROLE_DISPOSITIVO'];
    }

    public function eraseCredentials(): void
    {
    }

    /** @return non-empty-string */
    public function getUserIdentifier(): string
    {
        return '' !== $this->uuid ? $this->uuid : 'dispositivo';
    }
}
