<?php

declare(strict_types=1);

namespace App\EventListener;

use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Event\RequestEvent;
use Symfony\Component\HttpKernel\Event\ResponseEvent;
use Symfony\Component\HttpKernel\KernelEvents;

final class CorsRestritoListener
{
    /** @var list<string> */
    private array $origensPermitidas;

    public function __construct(
        #[Autowire('%env(HIVECODE_ORIGENS_PERMITIDAS)%')]
        string $origensPermitidasCsv,
    ) {
        $partes = array_map(
            static fn (string $origem): string => rtrim(trim($origem), '/'),
            explode(',', $origensPermitidasCsv),
        );
        $this->origensPermitidas = array_values(array_filter($partes, static fn (string $o): bool => '' !== $o));
    }

    #[AsEventListener(event: KernelEvents::REQUEST, priority: 250)]
    public function aoReceberRequisicao(RequestEvent $event): void
    {
        if (!$event->isMainRequest()) {
            return;
        }

        $request = $event->getRequest();
        if (!str_starts_with($request->getPathInfo(), '/api/')) {
            return;
        }

        $origem = $this->extrairOrigem($request->headers->get('Origin'));
        if (null === $origem) {
            return;
        }

        if (!$this->origemPermitida($origem)) {
            $event->setResponse(new JsonResponse([
                'success' => false,
                'error' => 'Origem não permitida pela política de CORS.',
                'code' => 'origem_nao_permitida',
            ], Response::HTTP_FORBIDDEN));

            return;
        }

        if ('OPTIONS' === $request->getMethod()) {
            $resposta = new Response('', Response::HTTP_NO_CONTENT);
            $this->aplicarCabecalhos($resposta, $origem);
            $event->setResponse($resposta);
        }
    }

    #[AsEventListener(event: KernelEvents::RESPONSE, priority: 0)]
    public function aoEnviarResposta(ResponseEvent $event): void
    {
        if (!$event->isMainRequest()) {
            return;
        }

        $request = $event->getRequest();
        if (!str_starts_with($request->getPathInfo(), '/api/')) {
            return;
        }

        $origem = $this->extrairOrigem($request->headers->get('Origin'));
        if (null === $origem || !$this->origemPermitida($origem)) {
            return;
        }

        $this->aplicarCabecalhos($event->getResponse(), $origem);
    }

    private function extrairOrigem(?string $origem): ?string
    {
        if (null === $origem || '' === trim($origem)) {
            return null;
        }

        return rtrim(trim($origem), '/');
    }

    private function origemPermitida(string $origem): bool
    {
        return in_array($origem, $this->origensPermitidas, true);
    }

    private function aplicarCabecalhos(Response $resposta, string $origem): void
    {
        $resposta->headers->set('Access-Control-Allow-Origin', $origem);
        $resposta->headers->set('Vary', 'Origin');
        $resposta->headers->set('Access-Control-Allow-Credentials', 'true');
        $resposta->headers->set('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
        $resposta->headers->set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Hivecode-Cli');
        $resposta->headers->set('Access-Control-Expose-Headers', 'ETag, Link');
        $resposta->headers->set('Access-Control-Max-Age', '3600');
    }
}
