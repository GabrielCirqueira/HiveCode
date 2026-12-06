<?php

declare(strict_types=1);

namespace App\Entity;

use App\Enum\TipoEventoAuditoria;
use App\Repository\EventoDeAuditoriaRepository;
use App\Support\GeradorDeUuid;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity(repositoryClass: EventoDeAuditoriaRepository::class)]
#[ORM\Table(name: 'evento_auditoria')]
#[ORM\Index(name: 'IDX_EVENTO_AUDITORIA_USUARIO_DATA', columns: ['usuario_id', 'ocorrido_em'])]
#[ORM\Index(name: 'IDX_EVENTO_AUDITORIA_TIPO', columns: ['tipo'])]
class EventoDeAuditoria
{
    #[ORM\Id]
    #[ORM\Column(type: 'string', length: 36)]
    private string $uuid;

    #[ORM\ManyToOne(targetEntity: Usuario::class)]
    #[ORM\JoinColumn(name: 'usuario_id', referencedColumnName: 'id', nullable: true, onDelete: 'CASCADE')]
    private ?Usuario $usuario;

    #[ORM\ManyToOne(targetEntity: Dispositivo::class)]
    #[ORM\JoinColumn(name: 'dispositivo_uuid', referencedColumnName: 'uuid', nullable: true, onDelete: 'SET NULL')]
    private ?Dispositivo $dispositivo;

    #[ORM\Column(type: 'string', length: 48, enumType: TipoEventoAuditoria::class)]
    private TipoEventoAuditoria $tipo;

    #[ORM\Column(type: 'string', length: 180, nullable: true)]
    private ?string $detalhe;

    #[ORM\Column(type: 'string', length: 64)]
    private string $ip;

    #[ORM\Column(type: 'datetime_immutable')]
    private \DateTimeImmutable $ocorridoEm;

    public function __construct(
        ?Usuario $usuario,
        ?Dispositivo $dispositivo,
        TipoEventoAuditoria $tipo,
        string $ip,
        ?string $detalhe = null,
    ) {
        $this->uuid = GeradorDeUuid::gerar();
        $this->usuario = $usuario;
        $this->dispositivo = $dispositivo;
        $this->tipo = $tipo;
        $this->ip = mb_substr(trim($ip), 0, 64);
        $this->detalhe = null !== $detalhe ? mb_substr(trim($detalhe), 0, 180) : null;
        $this->ocorridoEm = new \DateTimeImmutable();
    }

    public function uuid(): string
    {
        return $this->uuid;
    }

    public function usuario(): ?Usuario
    {
        return $this->usuario;
    }

    public function dispositivo(): ?Dispositivo
    {
        return $this->dispositivo;
    }

    public function tipo(): TipoEventoAuditoria
    {
        return $this->tipo;
    }

    public function detalhe(): ?string
    {
        return $this->detalhe;
    }

    public function ip(): string
    {
        return $this->ip;
    }

    public function ocorridoEm(): \DateTimeImmutable
    {
        return $this->ocorridoEm;
    }
}
