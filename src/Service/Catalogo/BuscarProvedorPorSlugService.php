<?php

declare(strict_types=1);

namespace App\Service\Catalogo;

use App\Entity\ProvedorDoCatalogo;
use App\Exception\Catalogo\CatalogoException;
use App\Repository\ProvedorDoCatalogoRepository;

final class BuscarProvedorPorSlugService
{
    public function __construct(
        private readonly ProvedorDoCatalogoRepository $provedorRepository,
    ) {
    }

    public function executar(string $slug): ProvedorDoCatalogo
    {
        $provedor = $this->provedorRepository->buscarAtivoPorSlug($slug);
        if (null === $provedor) {
            throw CatalogoException::provedorNaoEncontrado($slug);
        }

        return $provedor;
    }
}
