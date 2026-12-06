<?php

declare(strict_types=1);

namespace App\Controller\Cofre;

use App\Controller\Common\DefaultController;
use App\DataObject\Cofre\AtualizarPoolDTO;
use App\Entity\Usuario;
use App\Exception\Conta\ContaException;
use App\Service\Cofre\AtualizarPoolService;
use App\Service\Cofre\ObterPoolService;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/v1/pool', name: 'api_pool_')]
final class PoolController extends DefaultController
{
    public function __construct(
        private readonly ObterPoolService $obterPoolService,
        private readonly AtualizarPoolService $atualizarPoolService,
    ) {
    }

    #[Route('', name: 'obter', methods: ['GET'])]
    public function obter(): Response
    {
        return $this->success($this->obterPoolService->executar($this->usuarioAutenticado()));
    }

    #[Route('', name: 'atualizar', methods: ['PUT'])]
    public function atualizar(#[MapRequestPayload] AtualizarPoolDTO $dto): Response
    {
        return $this->success($this->atualizarPoolService->executar($this->usuarioAutenticado(), $dto));
    }

    private function usuarioAutenticado(): Usuario
    {
        $usuario = $this->getUser();
        if (!$usuario instanceof Usuario) {
            throw ContaException::sessaoInvalida();
        }

        return $usuario;
    }
}
