<?php

declare(strict_types=1);

namespace App\Service\Conta;

use App\Entity\Dispositivo;
use App\Entity\EventoDeAuditoria;
use App\Entity\Usuario;
use App\Enum\TipoEventoAuditoria;
use App\Repository\EventoDeAuditoriaRepository;

final class RegistrarAuditoriaService
{
    public function __construct(
        private readonly EventoDeAuditoriaRepository $auditoriaRepository,
    ) {
    }

    public function registrar(
        TipoEventoAuditoria $tipo,
        string $ip,
        ?Usuario $usuario = null,
        ?Dispositivo $dispositivo = null,
        ?string $detalhe = null,
    ): void {
        $evento = new EventoDeAuditoria(
            $usuario ?? $dispositivo?->usuario(),
            $dispositivo,
            $tipo,
            '' !== trim($ip) ? $ip : 'desconhecido',
            $detalhe,
        );

        $this->auditoriaRepository->salvar($evento);
    }
}
