<?php

declare(strict_types=1);

namespace App\Controller\Dispositivo;

use App\Controller\Common\DefaultController;
use App\Entity\Usuario;
use App\Enum\TipoEventoAuditoria;
use App\Exception\Conta\ContaException;
use App\Service\Conta\RegistrarAuditoriaService;
use App\Service\Dispositivo\GerarTokenDeVinculacaoService;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\RateLimiter\RateLimiterFactoryInterface;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/v1/vinculacoes', name: 'api_vinculacoes_')]
final class VinculacoesController extends DefaultController
{
    public function __construct(
        private readonly GerarTokenDeVinculacaoService $gerarTokenService,
        private readonly RegistrarAuditoriaService $auditoriaService,
        #[Autowire(service: 'limiter.vinculacao_gerar_usuario')]
        private readonly RateLimiterFactoryInterface $limiterVinculacao,
    ) {
    }

    #[Route('', name: 'gerar', methods: ['POST'])]
    public function gerar(Request $request): Response
    {
        $usuario = $this->getUser();
        if (!$usuario instanceof Usuario) {
            throw ContaException::sessaoExpirada();
        }

        if (!$this->limiterVinculacao->create($usuario->uuid())->consume(1)->isAccepted()) {
            throw ContaException::limiteDeTentativasAtingido();
        }

        $ip = $request->getClientIp() ?? 'desconhecido';
        $resultado = $this->gerarTokenService->executar($usuario, $ip);
        $this->auditoriaService->registrar(
            TipoEventoAuditoria::TOKEN_GERADO,
            $ip,
            $usuario,
        );

        $resposta = $this->created([
            'token' => $resultado->tokenEmClaro(),
            'expiraEm' => $resultado->expiraEm()->format(\DateTimeInterface::ATOM),
        ]);
        $resposta->headers->set('Cache-Control', 'no-store');

        return $resposta;
    }
}
