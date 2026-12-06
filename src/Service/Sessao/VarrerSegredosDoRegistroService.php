<?php

declare(strict_types=1);

namespace App\Service\Sessao;

final class VarrerSegredosDoRegistroService
{
    /**
     * @param array<string, mixed> $registro
     *
     * @return array{registro: array<string, mixed>, segredosOcultados: int}
     */
    public function executar(array $registro): array
    {
        $contagem = 0;
        $varrido = $this->varrer($registro, null, $contagem);

        return [
            'registro' => $varrido,
            'segredosOcultados' => $contagem,
        ];
    }

    private function varrer(mixed $valor, ?string $chave, int &$contagem): mixed
    {
        if (is_string($valor)) {
            return $this->redigirTexto($valor, $chave, $contagem);
        }
        if (!is_array($valor)) {
            return $valor;
        }
        $saida = [];
        foreach ($valor as $nome => $item) {
            $saida[$nome] = $this->varrer($item, is_string($nome) ? $nome : null, $contagem);
        }

        return $saida;
    }

    private function redigirTexto(string $texto, ?string $chave, int &$contagem): string
    {
        if ($chave !== null && preg_match('/(KEY|TOKEN|SECRET|PASSWORD)$/i', $chave) === 1) {
            $contagem++;

            return '[REDIGIDO:variavel]';
        }
        $atual = $texto;
        $atual = $this->trocar(
            $atual,
            '/-----BEGIN [A-Z ]*PRIVATE KEY-----.*?-----END [A-Z ]*PRIVATE KEY-----/s',
            '[REDIGIDO:pem]',
            $contagem,
        );
        $atual = $this->trocar(
            $atual,
            '/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/',
            '[REDIGIDO:jwt]',
            $contagem,
        );
        $atual = $this->trocar(
            $atual,
            '/Authorization:\s*Bearer\s+\S+/i',
            'Authorization: Bearer [REDIGIDO:bearer]',
            $contagem,
        );
        $atual = $this->trocar(
            $atual,
            '/https?:\/\/[^\/\s:@]+:[^\/\s@]+@/i',
            'https://[REDIGIDO:url]@',
            $contagem,
        );
        foreach (['sk-or-v1-', 'kilo_pat_', 'nvapi-', 'gsk_', 'csk_', 'mstrl_', 'AIza', 'AQ.', 'sk-'] as $prefixo) {
            $expressao = '/' . preg_quote($prefixo, '/') . '[A-Za-z0-9_-]{16,}/';
            $atual = $this->trocar($atual, $expressao, '[REDIGIDO:chave]', $contagem);
        }

        return $atual;
    }

    private function trocar(string $texto, string $padrao, string $marcador, int &$contagem): string
    {
        $resultado = preg_replace_callback($padrao, static function () use (&$contagem, $marcador): string {
            $contagem++;

            return $marcador;
        }, $texto);

        return is_string($resultado) ? $resultado : $texto;
    }
}
