<?php

declare(strict_types=1);

namespace App\EventListener;

use Monolog\Attribute\AsMonologProcessor;
use Monolog\LogRecord;

#[AsMonologProcessor]
final class FiltroDeLogSensivelProcessor
{
    private const array PADROES_SENSIVEIS = [
        '/HIVE-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}/i',
        '/hvc_[A-Za-z0-9_-]{16,}/',
        '/(?:gsk_|nvapi-|sk-or-v1-|kilo_pat_|csk-|AIza|AQ\.)[A-Za-z0-9._-]{12,}/',
        '/Bearer\s+[A-Za-z0-9._-]{16,}/i',
    ];

    private const array CHAVES_OMITIDAS = [
        'chave',
        'token',
        'credencial',
        'senha',
        'password',
        'authorization',
        'refresh_token',
        'body',
        'corpo',
        'content',
    ];

    public function __invoke(LogRecord $record): LogRecord
    {
        $mensagem = $this->redigirTexto($record->message);
        $contexto = $this->redigirArray($record->context);

        return $record->with(message: $mensagem, context: $contexto);
    }

    private function redigirTexto(string $texto): string
    {
        $resultado = $texto;
        foreach (self::PADROES_SENSIVEIS as $padrao) {
            $substituido = preg_replace($padrao, '[REDIGIDO]', $resultado);
            if (is_string($substituido)) {
                $resultado = $substituido;
            }
        }

        return $resultado;
    }

    /**
     * @param array<mixed> $dados
     *
     * @return array<mixed>
     */
    private function redigirArray(array $dados): array
    {
        $saida = [];
        foreach ($dados as $chave => $valor) {
            if (is_string($chave) && in_array(mb_strtolower($chave), self::CHAVES_OMITIDAS, true)) {
                $saida[$chave] = '[REDIGIDO]';
                continue;
            }
            if (is_string($valor)) {
                $saida[$chave] = $this->redigirTexto($valor);
            } elseif (is_array($valor)) {
                $saida[$chave] = $this->redigirArray($valor);
            } else {
                $saida[$chave] = $valor;
            }
        }

        return $saida;
    }
}
