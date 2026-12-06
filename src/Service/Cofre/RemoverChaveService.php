<?php

declare(strict_types=1);

namespace App\Service\Cofre;

use App\Entity\Usuario;
use App\Exception\Cofre\CofreException;
use App\Repository\ChaveDeProvedorRepository;

final class RemoverChaveService
{
    public function __construct(
        private readonly ChaveDeProvedorRepository $chaveRepository,
    ) {
    }

    public function executar(Usuario $usuario, string $uuid): void
    {
        $registro = $this->chaveRepository->buscarAtivaPorUuidEUsuario($uuid, $usuario);
        if (null === $registro) {
            throw CofreException::chaveNaoEncontrada();
        }

        $registro->marcarComoRemovida();
        $this->chaveRepository->salvar($registro);
    }
}
