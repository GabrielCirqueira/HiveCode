<?php

declare(strict_types=1);

namespace App\Service\Cofre;

use App\Entity\ChaveDeProvedor;
use App\Entity\Usuario;
use App\Repository\ChaveDeProvedorRepository;

final class ListarChavesService
{
    public function __construct(
        private readonly ChaveDeProvedorRepository $chaveRepository,
    ) {
    }

    /**
     * @return list<ChaveDeProvedor>
     */
    public function executar(Usuario $usuario): array
    {
        return $this->chaveRepository->listarAtivasPorUsuario($usuario);
    }
}
