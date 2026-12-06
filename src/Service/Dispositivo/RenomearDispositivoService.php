<?php

declare(strict_types=1);

namespace App\Service\Dispositivo;

use App\DataObject\Dispositivo\RenomearDispositivoDTO;
use App\Entity\Dispositivo;
use App\Entity\Usuario;
use App\Exception\Dispositivo\DispositivoException;
use App\Repository\DispositivoRepository;

final class RenomearDispositivoService
{
    public function __construct(
        private readonly DispositivoRepository $dispositivoRepository,
    ) {
    }

    public function executar(Usuario $usuario, string $uuid, RenomearDispositivoDTO $dto): Dispositivo
    {
        $dispositivo = $this->dispositivoRepository->buscarAtivoPorUuidEUsuario($uuid, $usuario);
        if (null === $dispositivo) {
            throw DispositivoException::dispositivoNaoEncontrado();
        }

        $dispositivo->renomear($dto->nome());
        $this->dispositivoRepository->salvar($dispositivo);

        return $dispositivo;
    }
}
