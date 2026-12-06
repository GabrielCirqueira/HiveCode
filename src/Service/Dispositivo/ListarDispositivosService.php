<?php

declare(strict_types=1);

namespace App\Service\Dispositivo;

use App\Entity\Dispositivo;
use App\Entity\Usuario;
use App\Repository\DispositivoRepository;

final class ListarDispositivosService
{
    public function __construct(
        private readonly DispositivoRepository $dispositivoRepository,
    ) {
    }

    /**
     * @return list<Dispositivo>
     */
    public function executar(Usuario $usuario): array
    {
        return $this->dispositivoRepository->listarAtivosPorUsuario($usuario);
    }
}
