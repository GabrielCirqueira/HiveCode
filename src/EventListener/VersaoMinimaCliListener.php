<?php

declare(strict_types=1);

namespace App\EventListener;

use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Event\RequestEvent;
use Symfony\Component\HttpKernel\KernelEvents;

#[AsEventListener(event: KernelEvents::REQUEST, priority: 200)]
final class VersaoMinimaCliListener
{
    private const array ROTAS_ISENTAS = [
        '/api/v1/saude',
        '/api/v1/health',
        '/api/v1/cli/versao',
    ];

    public function __construct(
        #[Autowire('%hivecode_versao_minima_cli%')]
        private readonly string $versaoMinimaCli = '0.2.0',
    ) {
    }

    public function __invoke(RequestEvent $event): void
    {
        if (!$event->isMainRequest()) {
            return;
        }

        $request = $event->getRequest();
        $caminho = $request->getPathInfo();

        if (!str_starts_with($caminho, '/api/v1/') || in_array($caminho, self::ROTAS_ISENTAS, true)) {
            return;
        }

        $cabecalho = $request->headers->get('X-Hivecode-Cli');
        if (null === $cabecalho || '' === trim($cabecalho)) {
            return;
        }

        $versaoInformada = ltrim(trim($cabecalho), 'vV');
        if (!preg_match('/^\d+\.\d+\.\d+/', $versaoInformada)) {
            return;
        }

        if (version_compare($versaoInformada, $this->versaoMinimaCli, '<')) {
            $event->setResponse(new JsonResponse([
                'success' => false,
                'error' => sprintf(
                    'Sua versão do Hivecode CLI (%s) está desatualizada. Versão mínima exigida: %s. Execute: hivecode atualizar',
                    $versaoInformada,
                    $this->versaoMinimaCli,
                ),
                'code' => 'cli_desatualizado',
            ], Response::HTTP_UPGRADE_REQUIRED));
        }
    }
}
