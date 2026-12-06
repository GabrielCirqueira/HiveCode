<?php

declare(strict_types=1);

namespace App\Controller\Painel;

use App\Controller\Common\DefaultController;
use App\Entity\Usuario;
use App\Exception\Conta\ContaException;
use App\Service\Painel\MontarPainelService;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

final class PainelController extends DefaultController
{
    public function __construct(
        private readonly MontarPainelService $painel,
    ) {
    }

    #[Route('/api/v1/painel', name: 'api_painel', methods: ['GET'])]
    public function painel(): Response
    {
        return $this->success($this->painel->executar($this->usuario()));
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
