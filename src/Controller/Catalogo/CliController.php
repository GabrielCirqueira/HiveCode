<?php

declare(strict_types=1);

namespace App\Controller\Catalogo;

use App\Controller\Common\DefaultController;
use App\Service\Catalogo\ObterVersaoCliService;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/v1/cli', name: 'api_cli_')]
final class CliController extends DefaultController
{
    private const int CACHE_PUBLICO_SEGUNDOS = 600;

    public function __construct(
        private readonly ObterVersaoCliService $obterVersaoCliService,
    ) {
    }

    #[Route('/versao', name: 'versao', methods: ['GET'])]
    public function versao(): Response
    {
        $manifesto = $this->obterVersaoCliService->executar();
        $resposta = $this->success($manifesto);
        $resposta->setPublic();
        $resposta->setMaxAge(self::CACHE_PUBLICO_SEGUNDOS);

        return $resposta;
    }
}
