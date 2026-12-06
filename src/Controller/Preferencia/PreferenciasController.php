<?php

declare(strict_types=1);

namespace App\Controller\Preferencia;

use App\Controller\Common\DefaultController;
use App\Entity\Usuario;
use App\Exception\Conta\ContaException;
use App\Service\Preferencia\PreferenciasDoCliService;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

final class PreferenciasController extends DefaultController
{
    public function __construct(
        private readonly PreferenciasDoCliService $preferencias,
    ) {
    }

    #[Route('/api/v1/preferencias', name: 'api_preferencias_obter', methods: ['GET'])]
    public function obter(): Response
    {
        return $this->success($this->preferencias->obter($this->usuario()));
    }

    #[Route('/api/v1/preferencias', name: 'api_preferencias_salvar', methods: ['PUT'])]
    public function salvar(Request $request): Response
    {
        /** @var array<string, mixed> $corpo */
        $corpo = $request->toArray();

        return $this->success($this->preferencias->salvar($this->usuario(), $corpo));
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
