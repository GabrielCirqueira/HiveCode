<?php

declare(strict_types=1);

namespace App\Infra\Cofre;

use App\Exception\Cofre\CofreException;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

final class CifradorDeChaves
{
    private const int TAMANHO_ID_CHAVE = 12;

    public function __construct(
        #[Autowire('%env(HIVECODE_CHAVE_MESTRA)%')]
        private readonly string $chaveMestraBase64,
    ) {
    }

    /**
     * @return array{textoCifrado: string, nonce: string, idDaChaveMestra: string}
     */
    public function cifrar(string $segredoEmClaro, ?string $chaveBase64Opcional = null): array
    {
        $chaveBinaria = $this->decodificarChaveMestra($chaveBase64Opcional ?? $this->chaveMestraBase64);
        $nonce = random_bytes(SODIUM_CRYPTO_SECRETBOX_NONCEBYTES);
        $cifrado = sodium_crypto_secretbox($segredoEmClaro, $nonce, $chaveBinaria);
        $idDaChave = substr(hash('sha256', $chaveBinaria), 0, self::TAMANHO_ID_CHAVE);
        sodium_memzero($chaveBinaria);

        return [
            'textoCifrado' => base64_encode($cifrado),
            'nonce' => base64_encode($nonce),
            'idDaChaveMestra' => $idDaChave,
        ];
    }

    public function decifrar(
        string $textoCifradoBase64,
        string $nonceBase64,
        ?string $chaveBase64Opcional = null,
    ): string {
        $chaveBinaria = $this->decodificarChaveMestra($chaveBase64Opcional ?? $this->chaveMestraBase64);
        $cifrado = base64_decode($textoCifradoBase64, true);
        $nonce = base64_decode($nonceBase64, true);

        if (false === $cifrado || false === $nonce || SODIUM_CRYPTO_SECRETBOX_NONCEBYTES !== strlen($nonce)) {
            sodium_memzero($chaveBinaria);
            throw CofreException::falhaAoDecifrarChave();
        }

        $aberto = sodium_crypto_secretbox_open($cifrado, $nonce, $chaveBinaria);
        sodium_memzero($chaveBinaria);

        if (false === $aberto) {
            throw CofreException::falhaAoDecifrarChave();
        }

        return $aberto;
    }

    private function decodificarChaveMestra(string $base64): string
    {
        $limpa = trim($base64);
        $binaria = base64_decode($limpa, true);
        if (false === $binaria || SODIUM_CRYPTO_SECRETBOX_KEYBYTES !== strlen($binaria)) {
            throw CofreException::chaveMestraInvalida();
        }

        return $binaria;
    }
}
