<?php

declare(strict_types=1);

namespace App\Controller\Dispositivo;

use App\Controller\Common\DefaultController;
use App\DataObject\Dispositivo\RenomearDispositivoDTO;
use App\Entity\Usuario;
use App\Enum\TipoEventoAuditoria;
use App\Exception\Catalogo\CatalogoException;
use App\Exception\Conta\ContaException;
use App\Feature\Dispositivo\DispositivoFeature;
use App\Serializer\Dispositivo\DispositivoSerializer;
use App\Service\Catalogo\ObterVersaoCliService;
use App\Service\Conta\RegistrarAuditoriaService;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/v1/dispositivos', name: 'api_dispositivos_')]
final class DispositivosController extends DefaultController
{
    public function __construct(
        private readonly DispositivoFeature $dispositivoFeature,
        private readonly DispositivoSerializer $serializer,
        private readonly ObterVersaoCliService $obterVersaoCliService,
        private readonly RegistrarAuditoriaService $auditoriaService,
    ) {
    }

    #[Route('', name: 'listar', methods: ['GET'])]
    public function listar(): Response
    {
        $usuario = $this->usuarioAutenticado();
        $versaoAtual = $this->obterVersaoAtualCli();
        $dispositivos = $this->dispositivoFeature->listar($usuario);

        return $this->success($this->serializer->serializarLista($dispositivos, $versaoAtual));
    }

    #[Route('/{uuid}', name: 'renomear', methods: ['PATCH'])]
    public function renomear(string $uuid, #[MapRequestPayload] RenomearDispositivoDTO $dto): Response
    {
        $usuario = $this->usuarioAutenticado();
        $versaoAtual = $this->obterVersaoAtualCli();
        $dispositivo = $this->dispositivoFeature->renomear($usuario, $uuid, $dto);

        return $this->success($this->serializer->serializar($dispositivo, $versaoAtual));
    }

    #[Route('/{uuid}', name: 'revogar', methods: ['DELETE'])]
    public function revogar(string $uuid, Request $request): Response
    {
        $usuario = $this->usuarioAutenticado();
        $this->dispositivoFeature->revogar($usuario, $uuid);
        $this->auditoriaService->registrar(
            TipoEventoAuditoria::DISPOSITIVO_REVOGADO,
            $request->getClientIp() ?? 'desconhecido',
            $usuario,
            null,
            'Revogado pelo painel web',
        );

        return $this->noContent();
    }

    #[Route('', name: 'revogar_todos', methods: ['DELETE'])]
    public function revogarTodos(Request $request): Response
    {
        $usuario = $this->usuarioAutenticado();
        $revogados = $this->dispositivoFeature->revogarTodos($usuario);
        $this->auditoriaService->registrar(
            TipoEventoAuditoria::DISPOSITIVO_REVOGADO,
            $request->getClientIp() ?? 'desconhecido',
            $usuario,
            null,
            sprintf('Saída global (%d dispositivo(s))', $revogados),
        );

        return $this->success(['revogados' => $revogados]);
    }

    private function usuarioAutenticado(): Usuario
    {
        $usuario = $this->getUser();
        if (!$usuario instanceof Usuario) {
            throw ContaException::sessaoExpirada();
        }

        return $usuario;
    }

    private function obterVersaoAtualCli(): ?string
    {
        try {
            $manifesto = $this->obterVersaoCliService->executar();

            return isset($manifesto['versao']) && is_string($manifesto['versao']) ? $manifesto['versao'] : null;
        } catch (CatalogoException) {
            return null;
        }
    }
}
