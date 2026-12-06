<?php

declare(strict_types=1);

namespace App\Service\Dispositivo;

use App\Entity\Usuario;
use App\Exception\Dispositivo\DispositivoException;
use App\Repository\DispositivoRepository;

final class RevogarDispositivoService
{
    public function __construct(
        private readonly DispositivoRepository $dispositivoRepository,
    ) {
    }

    public function executar(Usuario $usuario, string $uuid): void
    {
        $dispositivo = $this->dispositivoRepository->buscarAtivoPorUuidEUsuario($uuid, $usuario);
        if (null === $dispositivo) {
            throw DispositivoException::dispositivoNaoEncontrado();
        }

        $dispositivo->revogar();
        $this->dispositivoRepository->salvar($dispositivo);
    }
}
