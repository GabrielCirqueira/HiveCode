<?php

declare(strict_types=1);

namespace App\EventListener;

use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Component\HttpKernel\Event\ResponseEvent;
use Symfony\Component\HttpKernel\KernelEvents;

#[AsEventListener(event: KernelEvents::RESPONSE, priority: -10)]
final class CabecalhosDeSegurancaListener
{
    private const array PREFIXOS_SENSIVEIS = [
        '/api/v1/chaves',
        '/api/v1/vinculacoes',
        '/api/v1/dispositivo/',
        '/api/v1/conta/',
    ];

    public function __construct(
        #[Autowire('%kernel.environment%')]
        private readonly string $ambiente = 'dev',
    ) {
    }

    public function __invoke(ResponseEvent $event): void
    {
        if (!$event->isMainRequest()) {
            return;
        }

        $response = $event->getResponse();
        $headers = $response->headers;

        $headers->set('X-Content-Type-Options', 'nosniff');
        $headers->set('X-Frame-Options', 'DENY');
        $headers->set('Referrer-Policy', 'no-referrer');
        $headers->set('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
        $headers->set('Content-Security-Policy', $this->montarCsp());

        if ('prod' === $this->ambiente) {
            $headers->set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
        }

        $caminho = $event->getRequest()->getPathInfo();
        foreach (self::PREFIXOS_SENSIVEIS as $prefixo) {
            if (str_starts_with($caminho, $prefixo)) {
                $headers->set('Cache-Control', 'no-store');
                break;
            }
        }
    }

    private function montarCsp(): string
    {
        $scriptSrc = 'dev' === $this->ambiente
            ? "script-src 'self' 'unsafe-inline' http://localhost:5173 http://127.0.0.1:5173"
            : "script-src 'self'";
        $connectSrc = 'dev' === $this->ambiente
            ? "connect-src 'self' ws://localhost:5173 http://localhost:5173 http://127.0.0.1:5173"
            : "connect-src 'self'";

        return implode('; ', [
            "default-src 'self'",
            $scriptSrc,
            "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
            "font-src 'self' https://fonts.gstatic.com",
            "img-src 'self' data:",
            $connectSrc,
            "frame-ancestors 'none'",
            "base-uri 'self'",
            "form-action 'self'",
        ]);
    }
}
