<?php

declare(strict_types=1);

namespace App\Controller\Cofre;

use App\Controller\Common\DefaultController;
use App\DataObject\Cofre\GuardarChaveDTO;
use App\Entity\Usuario;
use App\Enum\TipoEventoAuditoria;
use App\Exception\Conta\ContaException;
use App\Feature\Cofre\CofreFeature;
use App\Serializer\Cofre\ChaveDeProvedorSerializer;
use App\Service\Conta\RegistrarAuditoriaService;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\RateLimiter\RateLimiterFactoryInterface;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/v1/chaves', name: 'api_chaves_')]
final class ChavesController extends DefaultController
{
    public function __construct(
        private readonly CofreFeature $cofreFeature,
        private readonly ChaveDeProvedorSerializer $serializer,
        private readonly RegistrarAuditoriaService $auditoriaService,
        #[Autowire(service: 'limiter.cofre_verificar_chave')]
        private readonly RateLimiterFactoryInterface $limiterVerificacao,
    ) {
    }

    #[Route('', name: 'listar', methods: ['GET'])]
    public function listar(): Response
    {
        $usuario = $this->usuarioAutenticado();
        $resposta = $this->success($this->serializer->serializarLista($this->cofreFeature->listar($usuario)));
        $resposta->headers->set('Cache-Control', 'no-store');

        return $resposta;
    }

    #[Route('', name: 'guardar', methods: ['POST'])]
    public function guardar(#[MapRequestPayload] GuardarChaveDTO $dto, Request $request): Response
    {
        $usuario = $this->usuarioAutenticado();
        $chave = $this->cofreFeature->guardar($usuario, $dto);
        $this->auditoriaService->registrar(
            TipoEventoAuditoria::CHAVE_CRIADA,
            $request->getClientIp() ?? 'desconhecido',
            $usuario,
            null,
            sprintf('Provedor: %s', $chave->provedor()->nome()),
        );
        $resposta = $this->created($this->serializer->serializar($chave));
        $resposta->headers->set('Cache-Control', 'no-store');

        return $resposta;
    }

    #[Route('/{uuid}', name: 'remover', methods: ['DELETE'])]
    public function remover(string $uuid, Request $request): Response
    {
        $usuario = $this->usuarioAutenticado();
        $this->cofreFeature->remover($usuario, $uuid);
        $this->auditoriaService->registrar(
            TipoEventoAuditoria::CHAVE_REMOVIDA,
            $request->getClientIp() ?? 'desconhecido',
            $usuario,
        );

        return $this->noContent();
    }

    #[Route('/{uuid}/verificar', name: 'verificar', methods: ['POST'])]
    public function verificar(string $uuid, Request $request): Response
    {
        $usuario = $this->usuarioAutenticado();
        if (!$this->limiterVerificacao->create($usuario->uuid())->consume(1)->isAccepted()) {
            throw ContaException::limiteDeTentativasAtingido();
        }

        $resultado = $this->cofreFeature->verificar($usuario, $uuid);
        $this->auditoriaService->registrar(
            TipoEventoAuditoria::CHAVE_VERIFICADA,
            $request->getClientIp() ?? 'desconhecido',
            $usuario,
            null,
            sprintf('Resultado: %s', $resultado->estado()->value),
        );
        $resposta = $this->success([
            'uuid' => $uuid,
            'estado' => $resultado->estado()->value,
            'mensagem' => $resultado->mensagem(),
            'verificadaEm' => $resultado->verificadaEm()->format(\DateTimeInterface::ATOM),
        ]);
        $resposta->headers->set('Cache-Control', 'no-store');

        return $resposta;
    }

    private function usuarioAutenticado(): Usuario
    {
        $usuario = $this->getUser();
        if (!$usuario instanceof Usuario) {
            throw ContaException::sessaoExpirada();
        }

        return $usuario;
    }
}
