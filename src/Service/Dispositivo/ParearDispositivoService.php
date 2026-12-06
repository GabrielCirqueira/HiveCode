<?php

declare(strict_types=1);

namespace App\Service\Dispositivo;

use App\DataObject\Dispositivo\ParearDispositivoDTO;
use App\DataObject\Dispositivo\ResultadoPareamentoDTO;
use App\Entity\Dispositivo;
use App\Exception\Dispositivo\DispositivoException;
use App\Repository\DispositivoRepository;
use App\Repository\TokenDeVinculacaoRepository;

final class ParearDispositivoService
{
    private const string PREFIXO_CREDENCIAL = 'hvc_';
    private const int TAMANHO_BYTES_CREDENCIAL = 32;
    private const int TAMANHO_PREFIXO_VISIVEL = 8;
    private const string ALGORITMO_HASH = 'sha256';

    public function __construct(
        private readonly TokenDeVinculacaoRepository $tokenRepository,
        private readonly DispositivoRepository $dispositivoRepository,
    ) {
    }

    public function executar(ParearDispositivoDTO $dto, string $ipOrigem): ResultadoPareamentoDTO
    {
        $agora = new \DateTimeImmutable();
        $hashToken = GerarTokenDeVinculacaoService::calcularHash($dto->token());
        $registroToken = $this->tokenRepository->buscarPorHash($hashToken);

        if (null === $registroToken) {
            throw DispositivoException::tokenInvalido();
        }
        if ($registroToken->isUsado()) {
            throw DispositivoException::tokenJaUtilizado();
        }
        if ($registroToken->isExpirado($agora)) {
            throw DispositivoException::tokenExpirado();
        }

        $consumido = $this->tokenRepository->consumirAtomicamentePorHash($hashToken, $agora);
        if (!$consumido) {
            throw DispositivoException::tokenJaUtilizado();
        }

        $credencialEmClaro = $this->gerarCredencial();
        $hashCredencial = self::calcularHashCredencial($credencialEmClaro);
        $prefixoVisivel = substr($credencialEmClaro, 0, self::TAMANHO_PREFIXO_VISIVEL);
        $usuario = $registroToken->usuario();

        $dispositivo = new Dispositivo(
            $usuario,
            $dto->nome(),
            $dto->sistema(),
            $dto->versaoDoCli(),
            $hashCredencial,
            $prefixoVisivel,
            $ipOrigem,
        );
        $this->dispositivoRepository->salvar($dispositivo);

        return new ResultadoPareamentoDTO($credencialEmClaro, $usuario->email(), $dispositivo);
    }

    public static function calcularHashCredencial(string $credencialEmClaro): string
    {
        return hash(self::ALGORITMO_HASH, trim($credencialEmClaro));
    }

    private function gerarCredencial(): string
    {
        $base64Url = rtrim(strtr(base64_encode(random_bytes(self::TAMANHO_BYTES_CREDENCIAL)), '+/', '-_'), '=');

        return self::PREFIXO_CREDENCIAL.$base64Url;
    }
}
