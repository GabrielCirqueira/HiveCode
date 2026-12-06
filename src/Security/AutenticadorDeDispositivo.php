<?php

declare(strict_types=1);

namespace App\Security;

use App\Entity\Dispositivo;
use App\Repository\DispositivoRepository;
use App\Service\Dispositivo\ParearDispositivoService;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Security\Core\Authentication\Token\TokenInterface;
use Symfony\Component\Security\Core\Exception\AuthenticationException;
use Symfony\Component\Security\Core\Exception\CustomUserMessageAuthenticationException;
use Symfony\Component\Security\Http\Authenticator\AbstractAuthenticator;
use Symfony\Component\Security\Http\Authenticator\Passport\Badge\UserBadge;
use Symfony\Component\Security\Http\Authenticator\Passport\Passport;
use Symfony\Component\Security\Http\Authenticator\Passport\SelfValidatingPassport;

final class AutenticadorDeDispositivo extends AbstractAuthenticator
{
    private const string PREFIXO_BEARER = 'Bearer ';
    private const string PREFIXO_CREDENCIAL = 'hvc_';
    private const string ROTA_PAREAR = '/api/v1/dispositivo/parear';
    private const string CABECALHO_VERSAO_CLI = 'X-Hivecode-Cli';
    private const string CHAVE_CODIGO_ERRO = 'code';

    public function __construct(
        private readonly DispositivoRepository $dispositivoRepository,
    ) {
    }

    public function supports(Request $request): ?bool
    {
        if (self::ROTA_PAREAR === $request->getPathInfo()) {
            return false;
        }

        return str_starts_with($request->getPathInfo(), '/api/v1/dispositivo');
    }

    public function authenticate(Request $request): Passport
    {
        $cabecalho = (string) $request->headers->get('Authorization', '');
        if (!str_starts_with($cabecalho, self::PREFIXO_BEARER)) {
            throw new CustomUserMessageAuthenticationException('Credencial de dispositivo ausente.', [self::CHAVE_CODIGO_ERRO => 'dispositivo_nao_autenticado']);
        }

        $credencial = trim(substr($cabecalho, strlen(self::PREFIXO_BEARER)));
        if (!str_starts_with($credencial, self::PREFIXO_CREDENCIAL)) {
            throw new CustomUserMessageAuthenticationException('Credencial de dispositivo inválida.', [self::CHAVE_CODIGO_ERRO => 'dispositivo_nao_autenticado']);
        }

        $hash = ParearDispositivoService::calcularHashCredencial($credencial);
        $dispositivo = $this->dispositivoRepository->buscarPorHashDaCredencial($hash);
        if (null === $dispositivo) {
            throw new CustomUserMessageAuthenticationException('Credencial de dispositivo não reconhecida.', [self::CHAVE_CODIGO_ERRO => 'dispositivo_revogado']);
        }

        if ($dispositivo->isRevogado()) {
            throw new CustomUserMessageAuthenticationException('Este dispositivo foi revogado. Execute hivecode login novamente.', [self::CHAVE_CODIGO_ERRO => 'dispositivo_revogado']);
        }

        $agora = new \DateTimeImmutable();
        if ($dispositivo->isExpiradoPorInatividade($agora)) {
            throw new CustomUserMessageAuthenticationException('A credencial deste dispositivo expirou por inatividade. Execute hivecode login novamente.', [self::CHAVE_CODIGO_ERRO => 'dispositivo_expirado']);
        }

        if ($dispositivo->isDeveAtualizarUltimoAcesso($agora)) {
            $versaoHeader = $request->headers->get(self::CABECALHO_VERSAO_CLI);
            $dispositivo->registrarAcesso(
                $request->getClientIp() ?? 'desconhecido',
                is_string($versaoHeader) ? $versaoHeader : null,
                $agora,
            );
            $this->dispositivoRepository->salvar($dispositivo);
        }

        return new SelfValidatingPassport(
            new UserBadge($dispositivo->uuid(), static fn (): Dispositivo => $dispositivo),
        );
    }

    public function onAuthenticationSuccess(Request $request, TokenInterface $token, string $firewallName): ?Response
    {
        return null;
    }

    public function onAuthenticationFailure(Request $request, AuthenticationException $exception): ?Response
    {
        $dados = $exception->getMessageData();
        $codigo = isset($dados[self::CHAVE_CODIGO_ERRO]) && is_string($dados[self::CHAVE_CODIGO_ERRO])
            ? $dados[self::CHAVE_CODIGO_ERRO]
            : 'dispositivo_nao_autenticado';

        return new JsonResponse([
            'success' => false,
            'error' => $exception->getMessageKey(),
            'code' => $codigo,
        ], Response::HTTP_UNAUTHORIZED);
    }
}
