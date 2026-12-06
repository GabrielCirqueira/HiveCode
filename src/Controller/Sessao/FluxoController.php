<?php

declare(strict_types=1);

namespace App\Controller\Sessao;

use App\Controller\Common\DefaultController;
use App\Entity\Usuario;
use App\Exception\Conta\ContaException;
use App\Repository\EventoDeSessaoRepository;
use App\Service\Sessao\EmitirFluxoDaSessaoService;
use App\Service\Sessao\LimiteDeConexoesDoFluxo;
use App\Service\Sessao\ObterSessaoService;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/v1/sessoes', name: 'api_sessoes_fluxo_')]
final class FluxoController extends DefaultController
{
    public function __construct(
        private readonly ObterSessaoService $obterSessaoService,
        private readonly EmitirFluxoDaSessaoService $emitirFluxoService,
        private readonly LimiteDeConexoesDoFluxo $limite,
        private readonly EventoDeSessaoRepository $eventos,
    ) {
    }

    #[Route('/{uuid}/fluxo', name: 'abrir', methods: ['GET'])]
    public function abrir(string $uuid, Request $request): Response
    {
        $usuario = $this->usuario();
        $sessao = $this->obterSessaoService->executar($usuario, $uuid);
        $this->limite->reservar($usuario->uuid());
        $inicio = $this->inicio($request, $this->eventos->ultimaSequencia($sessao));
        $resposta = new StreamedResponse(function () use ($sessao, $inicio, $usuario): void {
            try {
                $this->emitirFluxoService->emitir($sessao, $inicio);
            } finally {
                $this->limite->liberar($usuario->uuid());
            }
        });
        $resposta->headers->set('Content-Type', 'text/event-stream');
        $resposta->headers->set('Cache-Control', 'no-cache');
        $resposta->headers->set('X-Accel-Buffering', 'no');

        return $resposta;
    }

    private function inicio(Request $request, int $ultima): int
    {
        $cabecalho = $request->headers->get('Last-Event-ID');
        if (is_string($cabecalho) && is_numeric($cabecalho)) {
            return (int) $cabecalho;
        }

        return $ultima;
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
