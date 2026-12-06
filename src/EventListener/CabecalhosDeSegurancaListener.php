<?php

declare(strict_types=1);

namespace App\EventListener;

use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Component\HttpFoundation\Request;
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
        #[Autowire('%env(int:FRONTEND_PORT)%')]
        private readonly int $portaDoFrontend = 5173,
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
        $headers->set('Content-Security-Policy', $this->montarCsp($event->getRequest()));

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

    private function montarCsp(Request $requisicao): string
    {
        $alias = $this->aliasDeLoopback($requisicao);

        return implode('; ', [
            "default-src 'self'",
            $this->diretiva('script-src', "'self'", trim("'unsafe-inline' " . $alias), true),
            $this->diretiva('style-src', "'self' 'unsafe-inline' https://fonts.googleapis.com", $alias, true),
            $this->diretiva('font-src', "'self' https://fonts.gstatic.com data:", $alias, true),
            "img-src 'self' data:",
            $this->diretiva(
                'connect-src',
                "'self' https://fonts.googleapis.com https://fonts.gstatic.com",
                trim($alias . ' ' . $this->aliasWs($alias)),
                false,
            ),
            "frame-ancestors 'none'",
            "base-uri 'self'",
            "form-action 'self'",
        ]);
    }

    private function aliasDeLoopback(Request $requisicao): string
    {
        if ('dev' !== $this->ambiente) {
            return '';
        }

        $host = $requisicao->getHost();
        $outro = match ($host) {
            'localhost' => '127.0.0.1',
            '127.0.0.1' => 'localhost',
            default => '',
        };
        if ('' === $outro) {
            return '';
        }

        $porta = $requisicao->getPort();
        $sufixo = in_array($porta, [80, 443], true) ? '' : ':' . $porta;

        return $requisicao->getScheme() . '://' . $outro . $sufixo;
    }

    private function aliasWs(string $aliasHttp): string
    {
        if ('' === $aliasHttp) {
            return '';
        }

        return preg_replace('#^http://#', 'ws://', $aliasHttp) ?? '';
    }

    private function diretiva(string $nome, string $base, string $extraEmDev, bool $somenteHttp): string
    {
        if ('dev' !== $this->ambiente) {
            return $nome . ' ' . $base;
        }

        $partes = [$nome, $base];
        if ('' !== $extraEmDev) {
            $partes[] = $extraEmDev;
        }
        $partes[] = $somenteHttp ? $this->origensHttp() : $this->origensHttp() . ' ' . $this->origensWs();

        return implode(' ', $partes);
    }

    private function origensHttp(): string
    {
        $porta = $this->portaDoFrontend;

        return "http://localhost:{$porta} http://127.0.0.1:{$porta}";
    }

    private function origensWs(): string
    {
        $porta = $this->portaDoFrontend;

        return "ws://localhost:{$porta} ws://127.0.0.1:{$porta}";
    }
}
