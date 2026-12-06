<?php

declare(strict_types=1);

namespace App\Service\Conta;

use App\Entity\EventoDeAuditoria;
use App\Entity\Usuario;
use App\Repository\EventoDeAuditoriaRepository;

final class ListarAtividadeService
{
    public function __construct(
        private readonly EventoDeAuditoriaRepository $auditoriaRepository,
    ) {
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function executar(Usuario $usuario, int $limite = 50): array
    {
        $eventos = $this->auditoriaRepository->listarRecentesPorUsuario($usuario, $limite);

        return array_map(
            static fn (EventoDeAuditoria $evento): array => [
                'uuid' => $evento->uuid(),
                'tipo' => $evento->tipo()->value,
                'rotulo' => $evento->tipo()->rotulo(),
                'detalhe' => $evento->detalhe(),
                'dispositivoNome' => $evento->dispositivo()?->nome(),
                'ip' => $evento->ip(),
                'ocorridoEm' => $evento->ocorridoEm()->format(\DateTimeInterface::ATOM),
            ],
            $eventos,
        );
    }
}
