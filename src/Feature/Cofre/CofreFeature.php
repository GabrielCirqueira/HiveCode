<?php

declare(strict_types=1);

namespace App\Feature\Cofre;

use App\DataObject\Cofre\GuardarChaveDTO;
use App\DataObject\Cofre\ResultadoVerificacaoChaveDTO;
use App\Entity\ChaveDeProvedor;
use App\Entity\Usuario;
use App\Service\Cofre\GuardarChaveService;
use App\Service\Cofre\ListarChavesService;
use App\Service\Cofre\RemoverChaveService;
use App\Service\Cofre\VerificarChaveService;

final class CofreFeature
{
    public function __construct(
        private readonly ListarChavesService $listarChavesService,
        private readonly GuardarChaveService $guardarChaveService,
        private readonly RemoverChaveService $removerChaveService,
        private readonly VerificarChaveService $verificarChaveService,
    ) {
    }

    /**
     * @return list<ChaveDeProvedor>
     */
    public function listar(Usuario $usuario): array
    {
        return $this->listarChavesService->executar($usuario);
    }

    public function guardar(Usuario $usuario, GuardarChaveDTO $dto): ChaveDeProvedor
    {
        return $this->guardarChaveService->executar($usuario, $dto);
    }

    public function remover(Usuario $usuario, string $uuid): void
    {
        $this->removerChaveService->executar($usuario, $uuid);
    }

    public function verificar(Usuario $usuario, string $uuid): ResultadoVerificacaoChaveDTO
    {
        return $this->verificarChaveService->executar($usuario, $uuid);
    }
}
