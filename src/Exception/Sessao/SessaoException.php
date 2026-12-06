<?php

declare(strict_types=1);

namespace App\Exception\Sessao;

use App\Interface\ExcecaoComCodigoInterface;

class SessaoException extends \DomainException implements ExcecaoComCodigoInterface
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

    public static function loteVazio(): self
    {
        return new self('O lote de eventos está vazio.', 422, 'lote_vazio');
    }

    public static function loteGrandeDemais(int $limite): self
    {
        return new self(
            sprintf('O lote passa de %d registros ou de 2 MB. Divida o envio.', $limite),
            413,
            'lote_grande_demais',
        );
    }

    public static function gzipInvalido(): self
    {
        return new self('O corpo gzip não pôde ser lido.', 422, 'gzip_invalido');
    }

    public static function jsonInvalido(): self
    {
        return new self('O corpo não é uma lista JSON de registros.', 422, 'json_invalido');
    }

    public static function registroInvalido(int $sequencia): self
    {
        return new self(
            sprintf('O registro da sequência %d não segue o formato da sessão.', $sequencia),
            422,
            'registro_invalido',
        );
    }

    public static function foraDeOrdem(int $esperada): self
    {
        return new self(
            sprintf('O lote está fora de ordem. A próxima sequência esperada é %d.', $esperada),
            409,
            'lote_fora_de_ordem',
        );
    }

    public static function quotaExcedida(): self
    {
        return new self(
            'A quota de 500 MB desta conta foi atingida. Apague sessões antigas na web para continuar.',
            409,
            'quota_excedida',
        );
    }

    public static function sessaoNaoEncontrada(): self
    {
        return new self('A sessão informada não existe nesta conta.', 404, 'sessao_nao_encontrada');
    }

    public static function fluxoLotado(): self
    {
        return new self('Há conexões demais acompanhando sessões nesta conta.', 429, 'fluxo_lotado');
    }

    public static function idLocalInvalido(): self
    {
        return new self('O identificador local da sessão é inválido.', 422, 'id_local_invalido');
    }
}
