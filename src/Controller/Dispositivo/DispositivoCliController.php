<?php

declare(strict_types=1);

namespace App\Controller\Dispositivo;

use App\Controller\Common\DefaultController;
use App\DataObject\Dispositivo\ParearDispositivoDTO;
use App\Entity\Dispositivo;
use App\Enum\TipoEventoAuditoria;
use App\Exception\Conta\ContaException;
use App\Exception\Dispositivo\DispositivoException;
use App\Serializer\Dispositivo\DispositivoSerializer;
use App\Service\Conta\RegistrarAuditoriaService;
use App\Service\Dispositivo\ParearDispositivoService;
use App\Service\Dispositivo\RevogarProprioDispositivoService;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\RateLimiter\RateLimiterFactoryInterface;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/v1/dispositivo', name: 'api_dispositivo_cli_')]
final class DispositivoCliController extends DefaultController
{
    public function __construct(
        private readonly ParearDispositivoService $parearService,
        private readonly RevogarProprioDispositivoService $revogarProprioService,
        private readonly DispositivoSerializer $serializer,
        private readonly RegistrarAuditoriaService $auditoriaService,
        #[Autowire(service: 'limiter.dispositivo_parear_ip')]
        private readonly RateLimiterFactoryInterface $limiterParear,
    ) {
    }

    #[Route('/parear', name: 'parear', methods: ['POST'])]
    public function parear(#[MapRequestPayload] ParearDispositivoDTO $dto, Request $request): Response
    {
        $ip = $request->getClientIp() ?? 'desconhecido';
        if (!$this->limiterParear->create($ip)->consume(1)->isAccepted()) {
            throw ContaException::limiteDeTentativasAtingido();
        }

        $resultado = $this->parearService->executar($dto, $ip);
        $this->auditoriaService->registrar(
            TipoEventoAuditoria::TOKEN_USADO,
            $ip,
            $resultado->dispositivo()->usuario(),
            $resultado->dispositivo(),
            sprintf('Dispositivo: %s (%s)', $resultado->dispositivo()->nome(), $resultado->dispositivo()->sistema()),
        );
        $resposta = $this->created([
            'credencial' => $resultado->credencialEmClaro(),
            'email' => $resultado->email(),
            'dispositivo' => $this->serializer->serializar($resultado->dispositivo()),
        ]);
        $resposta->headers->set('Cache-Control', 'no-store');

        return $resposta;
    }

    #[Route('/eu', name: 'eu', methods: ['GET'])]
    public function eu(): Response
    {
        $dispositivo = $this->dispositivoAutenticado();
        $usuario = $dispositivo->usuario();

        $resposta = $this->success([
            'dispositivo' => $this->serializer->serializar($dispositivo),
            'conta' => [
                'uuid' => $usuario->uuid(),
                'nome' => $usuario->nome(),
                'email' => $usuario->email(),
            ],
        ]);
        $resposta->headers->set('Cache-Control', 'no-store');

        return $resposta;
    }

    #[Route('/sair', name: 'sair', methods: ['POST'])]
    public function sair(Request $request): Response
    {
        $dispositivo = $this->dispositivoAutenticado();
        $this->revogarProprioService->executar($dispositivo);
        $this->auditoriaService->registrar(
            TipoEventoAuditoria::DISPOSITIVO_REVOGADO,
            $request->getClientIp() ?? 'desconhecido',
            $dispositivo->usuario(),
            $dispositivo,
            'Encerrado pelo próprio CLI',
        );

        return $this->success(['revogado' => true]);
    }

    private function dispositivoAutenticado(): Dispositivo
    {
        $principal = $this->getUser();
        if (!$principal instanceof Dispositivo) {
            throw DispositivoException::dispositivoRevogado();
        }

        return $principal;
    }
}
