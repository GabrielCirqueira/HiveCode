<?php

declare(strict_types=1);

namespace App\Infra\Provedores;

use App\DataObject\Cofre\ResultadoVerificacaoChaveDTO;
use App\Entity\ProvedorDoCatalogo;
use App\Enum\EstadoDaChave;
use GuzzleHttp\ClientInterface;
use GuzzleHttp\Exception\GuzzleException;

final class VerificadorDeChave
{
    private const float TIMEOUT_SEGUNDOS = 8.0;
    private const string CAMINHO_MODELOS = '/models';

    public function __construct(
        private readonly ClientInterface $httpClient,
    ) {
    }

    public function verificar(ProvedorDoCatalogo $provedor, string $chaveEmClaro): ResultadoVerificacaoChaveDTO
    {
        $url = rtrim($provedor->urlBaseApi(), '/').self::CAMINHO_MODELOS;
        $agora = new \DateTimeImmutable();

        try {
            $resposta = $this->httpClient->request('GET', $url, [
                'timeout' => self::TIMEOUT_SEGUNDOS,
                'connect_timeout' => self::TIMEOUT_SEGUNDOS,
                'http_errors' => false,
                'headers' => [
                    'Authorization' => 'Bearer '.$chaveEmClaro,
                    'Accept' => 'application/json',
                ],
            ]);

            $status = $resposta->getStatusCode();
            if ($status >= 200 && $status < 300) {
                return new ResultadoVerificacaoChaveDTO(
                    EstadoDaChave::VALIDA,
                    'Chave validada com sucesso no provedor.',
                    $agora,
                );
            }

            if (401 === $status || 403 === $status) {
                return new ResultadoVerificacaoChaveDTO(
                    EstadoDaChave::INVALIDA,
                    'O provedor recusou a chave informada (credencial inválida ou sem permissão).',
                    $agora,
                );
            }

            if (429 === $status || 402 === $status) {
                return new ResultadoVerificacaoChaveDTO(
                    EstadoDaChave::SEM_COTA,
                    'A chave foi reconhecida, mas está sem cota ou saldo no momento.',
                    $agora,
                );
            }

            return new ResultadoVerificacaoChaveDTO(
                EstadoDaChave::NAO_VERIFICADA,
                sprintf('O provedor respondeu HTTP %d durante a verificação.', $status),
                $agora,
            );
        } catch (GuzzleException) {
            return new ResultadoVerificacaoChaveDTO(
                EstadoDaChave::NAO_VERIFICADA,
                'Não foi possível contatar o provedor dentro do tempo limite.',
                $agora,
            );
        }
    }
}
