<?php

declare(strict_types=1);

namespace App\Security;

use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Security\Core\Authentication\Token\TokenInterface;
use Symfony\Component\Security\Core\Exception\AuthenticationException;
use Symfony\Component\Security\Core\Exception\CustomUserMessageAuthenticationException;
use Symfony\Component\Security\Http\Authenticator\AbstractAuthenticator;
use Symfony\Component\Security\Http\Authenticator\Passport\Passport;

final class AutenticadorDeDispositivo extends AbstractAuthenticator
{
    private const string PREFIXO_BEARER = 'Bearer ';
    private const string PREFIXO_CREDENCIAL = 'hvc_';
    private const string ROTA_PAREAR = '/api/v1/dispositivo/parear';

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
            throw new CustomUserMessageAuthenticationException('Credencial de dispositivo ausente.');
        }

        $credencial = trim(substr($cabecalho, strlen(self::PREFIXO_BEARER)));
        if (!str_starts_with($credencial, self::PREFIXO_CREDENCIAL)) {
            throw new CustomUserMessageAuthenticationException('Credencial de dispositivo inválida.');
        }

        throw new CustomUserMessageAuthenticationException('Credencial de dispositivo não reconhecida.');
    }

    public function onAuthenticationSuccess(Request $request, TokenInterface $token, string $firewallName): ?Response
    {
        return null;
    }

    public function onAuthenticationFailure(Request $request, AuthenticationException $exception): ?Response
    {
        return new JsonResponse([
            'success' => false,
            'error' => $exception->getMessageKey(),
            'code' => 'dispositivo_nao_autenticado',
        ], Response::HTTP_UNAUTHORIZED);
    }
}
