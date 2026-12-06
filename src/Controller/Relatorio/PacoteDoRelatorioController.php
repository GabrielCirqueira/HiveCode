<?php

declare(strict_types=1);

namespace App\Controller\Relatorio;

use App\Controller\Common\DefaultController;
use App\Entity\Usuario;
use App\Exception\Conta\ContaException;
use App\Service\Relatorio\MontarPacoteDeCorrecaoService;
use App\Service\Relatorio\ObterRelatorioService;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/v1/relatorios', name: 'api_relatorios_pacote_')]
final class PacoteDoRelatorioController extends DefaultController
{
    public function __construct(
        private readonly ObterRelatorioService $obterRelatorioService,
        private readonly MontarPacoteDeCorrecaoService $pacote,
    ) {
    }

    #[Route('/{uuid}/pacote', name: 'baixar', methods: ['GET'])]
    public function baixar(string $uuid, Request $request): Response
    {
        $relatorio = $this->obterRelatorioService->executar($this->usuario(), $uuid);
        $formato = 'json' === $request->query->get('formato') ? 'json' : 'markdown';
        $montado = $this->pacote->executar($relatorio, $this->sequencias($request->query->get('sequencias')));
        $conteudo = 'json' === $formato
        ? (string) json_encode($montado['json'], JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT)
        : $montado['markdown'];

        return $this->success(['formato' => $formato, 'conteudo' => $conteudo]);
    }

    /**
     * @return list<int>
     */
    private function sequencias(mixed $bruto): array
    {
        if (!is_string($bruto) || '' === trim($bruto)) {
            return [];
        }
        $numeros = [];
        foreach (explode(',', $bruto) as $parte) {
            if (is_numeric($parte)) {
                $numeros[] = (int) $parte;
            }
        }

        return $numeros;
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
