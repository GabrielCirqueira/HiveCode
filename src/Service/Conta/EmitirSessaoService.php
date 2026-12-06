<?php

declare(strict_types=1);

namespace App\Service\Conta;

use App\DataObject\Conta\ResultadoAutenticacaoDTO;
use App\Entity\RefreshToken;
use App\Entity\Usuario;
use App\Repository\RefreshTokenRepository;
use Lexik\Bundle\JWTAuthenticationBundle\Services\JWTTokenManagerInterface;

final class EmitirSessaoService
{
    private const int TAMANHO_BYTES_REFRESH = 32;
    private const int TTL_REFRESH_SEGUNDOS = 2592000;
    private const string ALGORITMO_HASH = 'sha256';

    public function __construct(
        private readonly JWTTokenManagerInterface $jwtManager,
        private readonly RefreshTokenRepository $refreshTokenRepository,
    ) {
    }

    public function executar(Usuario $usuario): ResultadoAutenticacaoDTO
    {
        $tokenJwt = $this->jwtManager->create($usuario);
        $refreshEmClaro = bin2hex(random_bytes(self::TAMANHO_BYTES_REFRESH));
        $refreshHash = hash(self::ALGORITMO_HASH, $refreshEmClaro);
        $expiraEm = new \DateTimeImmutable('+'.self::TTL_REFRESH_SEGUNDOS.' seconds');

        $registro = new RefreshToken();
        $registro->setRefreshToken($refreshHash);
        $registro->setUsername($usuario->getUserIdentifier());
        $registro->setValid(\DateTime::createFromImmutable($expiraEm));

        $this->refreshTokenRepository->salvar($registro);

        return new ResultadoAutenticacaoDTO($usuario, $tokenJwt, $refreshEmClaro, $expiraEm);
    }

    public function calcularHash(string $refreshEmClaro): string
    {
        return hash(self::ALGORITMO_HASH, $refreshEmClaro);
    }
}
