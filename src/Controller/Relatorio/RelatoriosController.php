<?php

declare(strict_types=1);

namespace App\Controller\Relatorio;

use App\Controller\Common\DefaultController;
use App\Entity\Usuario;
use App\Exception\Conta\ContaException;
use App\Repository\AnotacaoDeRelatorioRepository;
use App\Serializer\Relatorio\RelatorioSerializer;
use App\Service\Relatorio\AnotarRelatorioService;
use App\Service\Relatorio\ExcluirRelatorioService;
use App\Service\Relatorio\ListarRelatoriosService;
use App\Service\Relatorio\MudarEstadoDoRelatorioService;
use App\Service\Relatorio\ObterRelatorioService;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/v1/relatorios', name: 'api_relatorios_')]
final class RelatoriosController extends DefaultController
{
    public function __construct(
        private readonly ListarRelatoriosService $listarRelatoriosService,
        private readonly ObterRelatorioService $obterRelatorioService,
        private readonly AnotarRelatorioService $anotarRelatorioService,
        private readonly MudarEstadoDoRelatorioService $mudarEstadoService,
        private readonly ExcluirRelatorioService $excluirRelatorioService,
        private readonly AnotacaoDeRelatorioRepository $anotacoes,
        private readonly RelatorioSerializer $serializer,
    ) {
    }

    #[Route('', name: 'listar', methods: ['GET'])]
    public function listar(Request $request): Response
    {
        $itens = $this->listarRelatoriosService->executar(
            $this->usuario(),
            $this->texto($request, 'estado'),
            $this->texto($request, 'causa'),
        );

        return $this->success(['itens' => $this->serializer->serializarLista($itens)]);
    }

    #[Route('/{uuid}', name: 'detalhe', methods: ['GET'])]
    public function detalhe(string $uuid): Response
    {
        $relatorio = $this->obterRelatorioService->executar($this->usuario(), $uuid);

        return $this->success(
            $this->serializer->serializarDetalhe($relatorio, $this->anotacoes->listar($relatorio)),
        );
    }

    #[Route('/{uuid}/anotacoes', name: 'anotar', methods: ['POST'])]
    public function anotar(string $uuid, Request $request): Response
    {
        /** @var array<string, mixed> $corpo */
        $corpo = $request->toArray();
        $texto = is_string($corpo['texto'] ?? null) ? $corpo['texto'] : '';
        $sequencia = is_int($corpo['sequenciaDoEvento'] ?? null) ? $corpo['sequenciaDoEvento'] : null;
        $anotacao = $this->anotarRelatorioService->executar($this->usuario(), $uuid, $texto, $sequencia);

        return $this->success($this->serializer->serializarAnotacao($anotacao));
    }

    #[Route('/{uuid}', name: 'atualizar', methods: ['PATCH'])]
    public function atualizar(string $uuid, Request $request): Response
    {
        /** @var array<string, mixed> $corpo */
        $corpo = $request->toArray();
        $relatorio = $this->mudarEstadoService->executar(
            $this->usuario(),
            $uuid,
            is_string($corpo['estado'] ?? null) ? $corpo['estado'] : null,
            is_string($corpo['causa'] ?? null) ? $corpo['causa'] : null,
            is_string($corpo['versao'] ?? null) ? $corpo['versao'] : null,
        );

        return $this->success($this->serializer->serializar($relatorio));
    }

    #[Route('/{uuid}', name: 'excluir', methods: ['DELETE'])]
    public function excluir(string $uuid): Response
    {
        $this->excluirRelatorioService->executar($this->usuario(), $uuid);

        return $this->success(['excluido' => true]);
    }

    private function texto(Request $request, string $chave): ?string
    {
        $valor = $request->query->get($chave);

        return is_string($valor) ? $valor : null;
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
