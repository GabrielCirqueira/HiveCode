<?php

declare(strict_types=1);

namespace App\Controller\Catalogo;

use App\Controller\Common\DefaultController;
use App\Serializer\Catalogo\ProvedorDoCatalogoSerializer;
use App\Service\Catalogo\BuscarProvedorPorSlugService;
use App\Service\Catalogo\ListarProvedoresService;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/v1/provedores', name: 'api_provedores_')]
final class ProvedoresController extends DefaultController
{
    private const int CACHE_PUBLICO_SEGUNDOS = 3600;

    public function __construct(
        private readonly ListarProvedoresService $listarProvedoresService,
        private readonly BuscarProvedorPorSlugService $buscarProvedorPorSlugService,
        private readonly ProvedorDoCatalogoSerializer $serializer,
    ) {
    }

    #[Route('', name: 'listar', methods: ['GET'])]
    public function listar(): Response
    {
        $provedores = $this->listarProvedoresService->executar();
        $resposta = $this->success($this->serializer->serializarLista($provedores));
        $resposta->setPublic();
        $resposta->setMaxAge(self::CACHE_PUBLICO_SEGUNDOS);

        return $resposta;
    }

    #[Route('/{slug}', name: 'detalhar', methods: ['GET'])]
    public function detalhar(string $slug): Response
    {
        $provedor = $this->buscarProvedorPorSlugService->executar($slug);
        $resposta = $this->success($this->serializer->serializar($provedor));
        $resposta->setPublic();
        $resposta->setMaxAge(self::CACHE_PUBLICO_SEGUNDOS);

        return $resposta;
    }
}
