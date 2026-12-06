<?php

declare(strict_types=1);

namespace App\Controller\Dispositivo;

use App\Controller\Common\DefaultController;
use App\Entity\Dispositivo;
use App\Exception\Dispositivo\DispositivoException;
use App\Feature\Dispositivo\MontarConfiguracaoDoDispositivoFeature;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/v1/dispositivo', name: 'api_dispositivo_configuracao_')]
final class ConfiguracaoController extends DefaultController
{
    public function __construct(
        private readonly MontarConfiguracaoDoDispositivoFeature $montarFeature,
    ) {
    }

    #[Route('/configuracao', name: 'obter', methods: ['GET'])]
    public function obter(Request $request): Response
    {
        $principal = $this->getUser();
        if (!$principal instanceof Dispositivo) {
            throw DispositivoException::dispositivoRevogado();
        }

        $resultado = $this->montarFeature->executar($principal);
        $etagAtual = $resultado['etag'];
        $ifNoneMatch = trim((string) $request->headers->get('If-None-Match', ''));

        if ('' !== $ifNoneMatch && $ifNoneMatch === $etagAtual) {
            return new Response('', Response::HTTP_NOT_MODIFIED, [
                'ETag' => $etagAtual,
                'Cache-Control' => 'no-store',
            ]);
        }

        $resposta = $this->success([
            'versao' => $resultado['versao'],
            'provedores' => $resultado['provedores'],
        ]);
        $resposta->headers->set('ETag', $etagAtual);
        $resposta->headers->set('Cache-Control', 'no-store');

        return $resposta;
    }
}
