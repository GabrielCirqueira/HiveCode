<?php

declare(strict_types=1);

namespace App\Controller\Uso;

use App\Controller\Common\DefaultController;
use App\Entity\Usuario;
use App\Exception\Conta\ContaException;
use App\Service\Uso\MontarUsoService;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

final class UsoController extends DefaultController
{
    public function __construct(
        private readonly MontarUsoService $uso,
    ) {
    }

    #[Route('/api/v1/uso', name: 'api_uso', methods: ['GET'])]
    public function uso(Request $request): Response
    {
        $periodo = $request->query->get('periodo');
        $escolhido = is_string($periodo) && in_array($periodo, ['24h', '7d', '30d'], true) ? $periodo : '7d';

        return $this->success($this->uso->executar($this->usuario(), $escolhido));
    }

    private function usuario(): Usuario
    {
        $usuario = $this->getUser();
        if (!$usuario instanceof Usuario) {
            throw ContaException::sessaoExpirada();
        }

        return $usuario;
    }
}
