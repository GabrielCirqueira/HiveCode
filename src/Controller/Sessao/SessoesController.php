<?php

declare(strict_types=1);

namespace App\Controller\Sessao;

use App\Controller\Common\DefaultController;
use App\DataObject\Sessao\FiltroDeSessoes;
use App\Entity\Usuario;
use App\Exception\Conta\ContaException;
use App\Serializer\Sessao\SessaoSerializer;
use App\Service\Sessao\ExcluirSessaoService;
use App\Service\Sessao\ListarSessoesService;
use DateTimeImmutable;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/v1/sessoes', name: 'api_sessoes_')]
final class SessoesController extends DefaultController
{
    public function __construct(
        private readonly ListarSessoesService $listarSessoesService,
        private readonly ExcluirSessaoService $excluirSessaoService,
        private readonly SessaoSerializer $serializer,
    ) {
    }

    #[Route('', name: 'listar', methods: ['GET'])]
    public function listar(Request $request): Response
    {
        $usuario = $this->usuarioAutenticado();
        $resultado = $this->listarSessoesService->executar($usuario, $this->filtro($request));

        return $this->success([
            'itens' => $this->serializer->serializarLista($resultado['itens'], new DateTimeImmutable()),
            'proximoCursor' => $resultado['proximoCursor'],
        ]);
    }

    #[Route('/{uuid}', name: 'excluir', methods: ['DELETE'])]
    public function excluir(string $uuid): Response
    {
        $this->excluirSessaoService->executar($this->usuarioAutenticado(), $uuid);

        return $this->success(['excluida' => true]);
    }

    private function filtro(Request $request): FiltroDeSessoes
    {
        return new FiltroDeSessoes(
            $this->texto($request, 'projeto'),
            $this->texto($request, 'provedor'),
            $this->texto($request, 'estado'),
            $this->texto($request, 'desde'),
            $this->texto($request, 'ate'),
            $this->texto($request, 'texto'),
            $this->texto($request, 'cursor'),
            $request->query->getInt('limite', 20),
        );
    }

    private function texto(Request $request, string $chave): ?string
    {
        $valor = $request->query->get($chave);

        return is_string($valor) ? $valor : null;
    }

    private function usuarioAutenticado(): Usuario
    {
        $usuario = $this->getUser();
        if (!$usuario instanceof Usuario) {
            throw ContaException::sessaoExpirada();
        }

        return $usuario;
    }
}
