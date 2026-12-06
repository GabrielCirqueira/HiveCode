<?php

declare(strict_types=1);

namespace App\Controller\Sessao;

use App\Controller\Common\DefaultController;
use App\Entity\Usuario;
use App\Exception\Conta\ContaException;
use App\Repository\EventoDeSessaoRepository;
use App\Serializer\Sessao\EventoDeSessaoSerializer;
use App\Serializer\Sessao\SessaoSerializer;
use App\Service\Sessao\ListarEventosDaSessaoService;
use App\Service\Sessao\ObterSessaoService;
use DateTimeImmutable;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/v1/sessoes', name: 'api_sessoes_eventos_')]
final class EventosController extends DefaultController
{
    public function __construct(
        private readonly ObterSessaoService $obterSessaoService,
        private readonly ListarEventosDaSessaoService $listarEventosService,
        private readonly EventoDeSessaoRepository $eventos,
        private readonly SessaoSerializer $sessoes,
        private readonly EventoDeSessaoSerializer $serializer,
    ) {
    }

    #[Route('/{uuid}', name: 'detalhe', methods: ['GET'])]
    public function detalhe(string $uuid): Response
    {
        $sessao = $this->obterSessaoService->executar($this->usuario(), $uuid);
        $inicio = $this->eventos->buscarInicio($sessao);
        $ambiente = $inicio?->dados()['ambiente'] ?? null;

        return $this->success([
            'sessao' => $this->sessoes->serializar($sessao, new DateTimeImmutable()),
            'ambiente' => is_array($ambiente) ? $ambiente : null,
        ]);
    }

    #[Route('/{uuid}/eventos', name: 'listar', methods: ['GET'])]
    public function listar(string $uuid, Request $request): Response
    {
        $sessao = $this->obterSessaoService->executar($this->usuario(), $uuid);
        $tipos = $this->tipos($request->query->get('tipos'));
        $resultado = $this->listarEventosService->executar(
            $sessao,
            $request->query->getInt('depois', -1),
            $request->query->getInt('limite', 200),
            $tipos,
        );

        return $this->success([
            'itens' => $this->serializer->serializarLista($resultado['itens']),
            'proximaSequencia' => $resultado['proximaSequencia'],
        ]);
    }

    /**
     * @return list<string>
     */
    private function tipos(mixed $bruto): array
    {
        if (!is_string($bruto) || '' === trim($bruto)) {
            return [];
        }

        return array_values(array_filter(array_map(trim(...), explode(',', $bruto))));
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
