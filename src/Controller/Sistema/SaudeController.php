<?php

declare(strict_types=1);

namespace App\Controller\Sistema;

use App\Controller\Common\DefaultController;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

final class SaudeController extends DefaultController
{
    private const string VERSAO_PADRAO = '1.0.0-dev';
    private const string API_VERSAO_PADRAO = '1.0';
    private const string VERSAO_MINIMA_CLI_PADRAO = '0.2.0';

    public function __construct(
        #[Autowire('%app_version_padrao%')]
        private readonly string $versao = self::VERSAO_PADRAO,
        #[Autowire('%kernel.environment%')]
        private readonly string $ambiente = 'dev',
        #[Autowire('%hivecode_api_versao%')]
        private readonly string $apiVersao = self::API_VERSAO_PADRAO,
        #[Autowire('%hivecode_versao_minima_cli%')]
        private readonly string $versaoMinimaCli = self::VERSAO_MINIMA_CLI_PADRAO,
    ) {
    }

    #[Route('/api/v1/saude', name: 'api_saude', methods: ['GET'])]
    public function saude(): Response
    {
        return $this->success([
            'versao' => $this->versao,
            'ambiente' => $this->ambiente,
            'apiVersao' => $this->apiVersao,
            'versaoMinimaCli' => $this->versaoMinimaCli,
            'agoraUtc' => (new \DateTimeImmutable())->format(\DateTimeInterface::ATOM),
        ]);
    }
}
