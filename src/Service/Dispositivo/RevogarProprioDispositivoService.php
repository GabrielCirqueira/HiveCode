<?php

declare(strict_types=1);

namespace App\Service\Dispositivo;

use App\Entity\Dispositivo;
use App\Repository\DispositivoRepository;

final class RevogarProprioDispositivoService
{
    public function __construct(
        private readonly DispositivoRepository $dispositivoRepository,
    ) {
    }

    public function executar(Dispositivo $dispositivo): void
    {
        $dispositivo->revogar();
        $this->dispositivoRepository->salvar($dispositivo);
    }
}
