<?php

declare(strict_types=1);

namespace App\Feature\Dispositivo;

use App\DataObject\Dispositivo\RenomearDispositivoDTO;
use App\Entity\Dispositivo;
use App\Entity\Usuario;
use App\Service\Dispositivo\ListarDispositivosService;
use App\Service\Dispositivo\RenomearDispositivoService;
use App\Service\Dispositivo\RevogarDispositivoService;
use App\Service\Dispositivo\RevogarTodosDispositivosService;

final class DispositivoFeature
{
    public function __construct(
        private readonly ListarDispositivosService $listarService,
        private readonly RenomearDispositivoService $renomearService,
        private readonly RevogarDispositivoService $revogarService,
        private readonly RevogarTodosDispositivosService $revogarTodosService,
    ) {
    }

    /**
     * @return list<Dispositivo>
     */
    public function listar(Usuario $usuario): array
    {
        return $this->listarService->executar($usuario);
    }

    public function renomear(Usuario $usuario, string $uuid, RenomearDispositivoDTO $dto): Dispositivo
    {
        return $this->renomearService->executar($usuario, $uuid, $dto);
    }

    public function revogar(Usuario $usuario, string $uuid): void
    {
        $this->revogarService->executar($usuario, $uuid);
    }

    public function revogarTodos(Usuario $usuario): int
    {
        return $this->revogarTodosService->executar($usuario);
    }
}
