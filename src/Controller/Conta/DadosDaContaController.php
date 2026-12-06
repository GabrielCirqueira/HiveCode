<?php

declare(strict_types=1);

namespace App\Controller\Conta;

use App\Controller\Common\DefaultController;
use App\Entity\Usuario;
use App\Exception\Conta\ContaException;
use App\Service\Conta\ApagarDadosDaContaService;
use App\Service\Conta\ExportarDadosService;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

final class DadosDaContaController extends DefaultController
{
    public function __construct(
        private readonly ExportarDadosService $exportar,
        private readonly ApagarDadosDaContaService $apagar,
    ) {
    }

    #[Route('/api/v1/conta/exportacao', name: 'api_conta_exportacao', methods: ['GET'])]
    public function exportacao(): Response
    {
        $json = json_encode($this->exportar->executar($this->usuario()), JSON_THROW_ON_ERROR);
        $resposta = new Response($json, Response::HTTP_OK, ['Content-Type' => 'application/json']);
        $resposta->headers->set('Content-Disposition', 'attachment; filename="hivecode-dados.json"');

        return $resposta;
    }

    #[Route('/api/v1/conta/sessoes', name: 'api_conta_apagar_sessoes', methods: ['DELETE'])]
    public function apagarSessoes(): Response
    {
        $this->apagar->apagarSessoes($this->usuario());

        return $this->success(['apagadas' => true]);
    }

    #[Route('/api/v1/conta', name: 'api_conta_apagar', methods: ['DELETE'])]
    public function apagarConta(): Response
    {
        $this->apagar->apagarConta($this->usuario());

        return $this->success(['apagada' => true]);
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
