<?php

declare(strict_types=1);

namespace App\Service\Dispositivo;

use App\Entity\Usuario;
use App\Repository\DispositivoRepository;

final class RevogarTodosDispositivosService
{
    public function __construct(
        private readonly DispositivoRepository $dispositivoRepository,
    ) {
    }

    public function executar(Usuario $usuario): int
    {
        return $this->dispositivoRepository->revogarTodosPorUsuario($usuario, new \DateTimeImmutable());
    }
}
