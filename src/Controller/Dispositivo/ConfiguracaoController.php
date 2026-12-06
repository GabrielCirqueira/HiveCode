<?php

declare(strict_types=1);

namespace App\Controller\Dispositivo;

use App\Controller\Common\DefaultController;
use App\Entity\Dispositivo;
use App\Enum\TipoEventoAuditoria;
use App\Exception\Dispositivo\DispositivoException;
use App\Feature\Dispositivo\MontarConfiguracaoDoDispositivoFeature;
use App\Service\Conta\RegistrarAuditoriaService;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/v1/dispositivo', name: 'api_dispositivo_configuracao_')]
final class ConfiguracaoController extends DefaultController
{
    public function __construct(
        private readonly MontarConfiguracaoDoDispositivoFeature $montarFeature,
        private readonly RegistrarAuditoriaService $auditoriaService,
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

        $this->auditoriaService->registrar(
            TipoEventoAuditoria::CHAVES_ENTREGUES_DISPOSITIVO,
            $request->getClientIp() ?? 'desconhecido',
            $principal->usuario(),
            $principal,
            sprintf('%d provedor(es) entregues (versão %s)', count($resultado['provedores']), $resultado['versao']),
        );

        $resposta = $this->success([
            'versao' => $resultado['versao'],
            'provedores' => $resultado['provedores'],
            'preferencias' => $resultado['preferencias'],
        ]);
        $resposta->headers->set('ETag', $etagAtual);
        $resposta->headers->set('Cache-Control', 'no-store');

        return $resposta;
    }
}
