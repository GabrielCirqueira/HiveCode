<?php

declare(strict_types=1);

namespace App\Exception\Relatorio;

use App\Interface\ExcecaoComCodigoInterface;

class RelatorioException extends \DomainException implements ExcecaoComCodigoInterface
{
    private string $codigoErro;

    private function __construct(string $mensagem, int $statusHttp, string $codigoErro)
    {
        parent::__construct($mensagem, $statusHttp);
        $this->codigoErro = $codigoErro;
    }

    public function codigoDeErro(): string
    {
        return $this->codigoErro;
    }

    public static function naoEncontrado(): self
    {
        return new self('O relatório informado não existe nesta conta.', 404, 'relatorio_nao_encontrado');
    }

    public static function notaVazia(): self
    {
        return new self('A anotação precisa de um texto.', 422, 'anotacao_vazia');
    }

    public static function estadoInvalido(): self
    {
        return new self('O estado do relatório é inválido.', 422, 'estado_invalido');
    }

    public static function causaInvalida(): self
    {
        return new self('A causa do relatório é inválida.', 422, 'causa_invalida');
    }
}
