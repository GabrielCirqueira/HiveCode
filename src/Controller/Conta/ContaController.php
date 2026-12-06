<?php

declare(strict_types=1);

namespace App\Controller\Conta;

use App\Controller\Common\DefaultController;
use App\DataObject\Conta\CadastrarContaDTO;
use App\DataObject\Conta\EntrarDTO;
use App\DataObject\Conta\ResultadoAutenticacaoDTO;
use App\Entity\Usuario;
use App\Enum\TipoEventoAuditoria;
use App\Exception\Conta\ContaException;
use App\Feature\Conta\ContaFeature;
use App\Repository\UsuarioRepository;
use App\Serializer\Conta\UsuarioSerializer;
use App\Service\Conta\ListarAtividadeService;
use App\Service\Conta\RegistrarAuditoriaService;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\HttpFoundation\Cookie;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\RateLimiter\RateLimiterFactoryInterface;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/v1/conta', name: 'api_conta_')]
final class ContaController extends DefaultController
{
    private const string NOME_COOKIE_REFRESH = 'hivecode_refresh';
    private const string CAMINHO_COOKIE_REFRESH = '/api/v1/conta';
    private const string AMBIENTE_PRODUCAO = 'prod';

    public function __construct(
        private readonly ContaFeature $contaFeature,
        private readonly UsuarioSerializer $usuarioSerializer,
        private readonly RegistrarAuditoriaService $auditoriaService,
        private readonly ListarAtividadeService $listarAtividadeService,
        private readonly UsuarioRepository $usuarioRepository,
        #[Autowire(service: 'limiter.conta_cadastro_ip')]
        private readonly RateLimiterFactoryInterface $limiterCadastroIp,
        #[Autowire(service: 'limiter.conta_cadastro_email')]
        private readonly RateLimiterFactoryInterface $limiterCadastroEmail,
        #[Autowire(service: 'limiter.conta_login_ip')]
        private readonly RateLimiterFactoryInterface $limiterLoginIp,
        #[Autowire(service: 'limiter.conta_login_email')]
        private readonly RateLimiterFactoryInterface $limiterLoginEmail,
        #[Autowire('%kernel.environment%')]
        private readonly string $ambiente = 'dev',
    ) {
    }

    #[Route('/cadastro', name: 'cadastro', methods: ['POST'])]
    public function cadastro(#[MapRequestPayload] CadastrarContaDTO $dto, Request $request): Response
    {
        $this->garantirLimite($this->limiterCadastroIp, $request->getClientIp() ?? 'desconhecido');
        $this->garantirLimite($this->limiterCadastroEmail, $dto->email());

        $resultado = $this->contaFeature->cadastrar($dto);

        return $this->responderComSessao($resultado, Response::HTTP_CREATED);
    }

    #[Route('/entrar', name: 'entrar', methods: ['POST'])]
    public function entrar(#[MapRequestPayload] EntrarDTO $dto, Request $request): Response
    {
        $ip = $request->getClientIp() ?? 'desconhecido';
        $this->garantirLimite($this->limiterLoginIp, $ip);
        $this->garantirLimite($this->limiterLoginEmail, $dto->email());

        try {
            $resultado = $this->contaFeature->entrar($dto);
        } catch (ContaException $erro) {
            $usuarioAlvo = $this->usuarioRepository->buscarPorEmail($dto->email());
            $this->auditoriaService->registrar(
                TipoEventoAuditoria::LOGIN_FALHA,
                $ip,
                $usuarioAlvo,
                null,
                'Falha de autenticação',
            );
            throw $erro;
        }

        $this->auditoriaService->registrar(
            TipoEventoAuditoria::LOGIN_SUCESSO,
            $ip,
            $resultado->usuario(),
        );

        return $this->responderComSessao($resultado, Response::HTTP_OK);
    }

    #[Route('/renovar', name: 'renovar', methods: ['POST'])]
    public function renovar(Request $request): Response
    {
        $refreshCookie = $request->cookies->get(self::NOME_COOKIE_REFRESH);
        $resultado = $this->contaFeature->renovar(is_string($refreshCookie) ? $refreshCookie : null);

        return $this->responderComSessao($resultado, Response::HTTP_OK);
    }

    #[Route('/sair', name: 'sair', methods: ['POST'])]
    public function sair(Request $request): Response
    {
        $refreshCookie = $request->cookies->get(self::NOME_COOKIE_REFRESH);
        $this->contaFeature->sair(is_string($refreshCookie) ? $refreshCookie : null);

        $resposta = $this->success(['encerrado' => true]);
        $resposta->headers->setCookie($this->criarCookieDeLimpeza());

        return $resposta;
    }

    #[Route('/eu', name: 'eu', methods: ['GET'])]
    public function eu(): Response
    {
        $usuario = $this->getUser();
        if (!$usuario instanceof Usuario) {
            throw ContaException::sessaoExpirada();
        }

        return $this->success($this->usuarioSerializer->serializar($usuario));
    }

    #[Route('/atividade', name: 'atividade', methods: ['GET'])]
    public function atividade(): Response
    {
        $usuario = $this->getUser();
        if (!$usuario instanceof Usuario) {
            throw ContaException::sessaoExpirada();
        }

        return $this->success($this->listarAtividadeService->executar($usuario));
    }

    private function garantirLimite(RateLimiterFactoryInterface $factory, string $chave): void
    {
        $consumo = $factory->create($chave)->consume(1);
        if (!$consumo->isAccepted()) {
            throw ContaException::limiteDeTentativasAtingido();
        }
    }

    private function responderComSessao(ResultadoAutenticacaoDTO $resultado, int $status): Response
    {
        $resposta = $this->success([
            'usuario' => $this->usuarioSerializer->serializar($resultado->usuario()),
            'token' => $resultado->token(),
        ], $status);

        $cookie = Cookie::create(self::NOME_COOKIE_REFRESH)
            ->withValue($resultado->refreshToken())
            ->withExpires($resultado->refreshExpiraEm())
            ->withPath(self::CAMINHO_COOKIE_REFRESH)
            ->withSecure(self::AMBIENTE_PRODUCAO === $this->ambiente)
            ->withHttpOnly(true)
            ->withSameSite(Cookie::SAMESITE_LAX);

        $resposta->headers->setCookie($cookie);
        $resposta->headers->set('Cache-Control', 'no-store');

        return $resposta;
    }

    private function criarCookieDeLimpeza(): Cookie
    {
        return Cookie::create(self::NOME_COOKIE_REFRESH)
            ->withValue('')
            ->withExpires(1)
            ->withPath(self::CAMINHO_COOKIE_REFRESH)
            ->withSecure(self::AMBIENTE_PRODUCAO === $this->ambiente)
            ->withHttpOnly(true)
            ->withSameSite(Cookie::SAMESITE_LAX);
    }
}
