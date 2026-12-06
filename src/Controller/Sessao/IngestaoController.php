<?php

declare(strict_types=1);

namespace App\Controller\Sessao;

use App\Controller\Common\DefaultController;
use App\DataObject\Sessao\AtualizarMetadadosDaSessaoDTO;
use App\Entity\Dispositivo;
use App\Exception\Conta\ContaException;
use App\Exception\Dispositivo\DispositivoException;
use DateTimeInterface;
use App\Service\Sessao\AtualizarMetadadosDaSessaoService;
use App\Service\Sessao\IngerirEventosService;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\RateLimiter\RateLimiterFactoryInterface;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/v1/dispositivo/sessoes', name: 'api_dispositivo_sessoes_')]
final class IngestaoController extends DefaultController
{
    public function __construct(
        private readonly IngerirEventosService $ingerirEventosService,
        private readonly AtualizarMetadadosDaSessaoService $atualizarMetadadosService,
        #[Autowire(service: 'limiter.sessao_ingestao_dispositivo')]
        private readonly RateLimiterFactoryInterface $limiter,
    ) {
    }

    #[Route(
        '/{idLocal}/eventos',
        name: 'ingerir',
        methods: ['POST'],
        requirements: ['idLocal' => '[A-Za-z0-9_-]{1,80}'],
    )]
    public function ingerir(string $idLocal, Request $request): Response
    {
        $dispositivo = $this->dispositivoAutenticado();
        $this->consumirLimite($dispositivo);
        $resultado = $this->ingerirEventosService->executar(
            $dispositivo,
            $idLocal,
            $request->getContent(),
            $request->headers->get('Content-Encoding'),
            $request->getClientIp() ?? 'desconhecido',
        );

        return $this->success($resultado);
    }

    #[Route('/{idLocal}', name: 'metadados', methods: ['PUT'], requirements: ['idLocal' => '[A-Za-z0-9_-]{1,80}'])]
    public function metadados(
        string $idLocal,
        #[MapRequestPayload] AtualizarMetadadosDaSessaoDTO $dto,
        Request $request,
    ): Response {
        $dispositivo = $this->dispositivoAutenticado();
        $this->consumirLimite($dispositivo);
        $sessao = $this->atualizarMetadadosService->executar($dispositivo, $idLocal, $dto);

        return $this->success([
            'uuid' => $sessao->uuid(),
            'idLocal' => $sessao->idLocal(),
            'titulo' => $sessao->titulo(),
            'estado' => $sessao->estado()->value,
            'encerradaEm' => $sessao->encerradaEm()?->format(DateTimeInterface::ATOM),
        ]);
    }

    private function dispositivoAutenticado(): Dispositivo
    {
        $principal = $this->getUser();
        if (!$principal instanceof Dispositivo) {
            throw DispositivoException::dispositivoRevogado();
        }

        return $principal;
    }

    private function consumirLimite(Dispositivo $dispositivo): void
    {
        if (!$this->limiter->create($dispositivo->uuid())->consume(1)->isAccepted()) {
            throw ContaException::limiteDeTentativasAtingido();
        }
    }
}
