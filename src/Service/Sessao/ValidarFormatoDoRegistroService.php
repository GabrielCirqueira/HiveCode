<?php

declare(strict_types=1);

namespace App\Service\Sessao;

use App\Exception\Sessao\SessaoException;
use DateTimeImmutable;

final class ValidarFormatoDoRegistroService
{
    /** @var list<string> */
    private const array TIPOS = [
        'sessao_iniciada',
        'mensagem_do_usuario',
        'resposta_do_assistente',
        'ferramenta_iniciada',
        'ferramenta_concluida',
        'arquivo_lido',
        'arquivo_alterado',
        'comando_executado',
        'aprovacao',
        'provedor_trocado',
        'erro_ocorrido',
        'verificacao',
        'compactacao',
        'comando_slash',
        'resposta_reiniciada',
        'uso_de_tokens',
        'relatorio_enviado',
    ];

    /**
     * @param array<string, mixed> $registro
     *
     * @return array{sequencia: int, instante: DateTimeImmutable, tipo: string, dados: array<string, mixed>}
     */
    public function executar(array $registro): array
    {
        $sequencia = $registro['sequencia'] ?? 0;
        if (!is_int($sequencia) || $sequencia < 0) {
            throw SessaoException::registroInvalido(is_int($sequencia) ? $sequencia : 0);
        }
        if (1 !== ($registro['versaoDoFormato'] ?? null)) {
            throw SessaoException::registroInvalido($sequencia);
        }
        $tipo = $registro['tipo'] ?? null;
        if (!is_string($tipo) || !in_array($tipo, self::TIPOS, true)) {
            throw SessaoException::registroInvalido($sequencia);
        }
        $dados = $registro['dados'] ?? null;
        if (!is_array($dados) || ([] !== $dados && array_is_list($dados))) {
            throw SessaoException::registroInvalido($sequencia);
        }
        $instante = $this->lerInstante($registro['instante'] ?? null, $sequencia);

        /** @var array<string, mixed> $dados */
        return [
            'sequencia' => $sequencia,
            'instante' => $instante,
            'tipo' => $tipo,
            'dados' => $dados,
        ];
    }

    private function lerInstante(mixed $valor, int $sequencia): DateTimeImmutable
    {
        if (!is_string($valor) || '' === $valor) {
            throw SessaoException::registroInvalido($sequencia);
        }
        try {
            return new DateTimeImmutable($valor);
        } catch (\Exception) {
            throw SessaoException::registroInvalido($sequencia);
        }
    }
}
