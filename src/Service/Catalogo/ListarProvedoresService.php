<?php

declare(strict_types=1);

namespace App\Service\Catalogo;

use App\Entity\ProvedorDoCatalogo;
use App\Repository\ProvedorDoCatalogoRepository;

final class ListarProvedoresService
{
    public function __construct(
        private readonly ProvedorDoCatalogoRepository $provedorRepository,
    ) {
    }

    /**
     * @return list<ProvedorDoCatalogo>
     */
    public function executar(): array
    {
        return $this->provedorRepository->listarAtivosOrdenados();
    }
}
