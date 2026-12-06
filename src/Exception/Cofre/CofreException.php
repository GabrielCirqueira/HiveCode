<?php

declare(strict_types=1);

namespace App\Exception\Cofre;

use App\Interface\ExcecaoComCodigoInterface;

class CofreException extends \DomainException implements ExcecaoComCodigoInterface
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

    public static function chaveMestraInvalida(): self
    {
        return new self(
            'A chave mestra do cofre não está configurada corretamente no servidor.',
            500,
            'chave_mestra_invalida',
        );
    }

    public static function chaveNaoEncontrada(): self
    {
        return new self(
            'Nenhuma chave ativa foi encontrada para o identificador informado.',
            404,
            'chave_nao_encontrada',
        );
    }

    public static function formatoDeChaveInvalido(string $nomeProvedor): self
    {
        return new self(
            sprintf('O formato da chave informada não corresponde ao padrão esperado para %s.', $nomeProvedor),
            422,
            'chave_invalida',
        );
    }

    public static function falhaAoDecifrarChave(): self
    {
        return new self(
            'Não foi possível decifrar a chave armazenada. Verifique se a chave mestra corresponde ao registro.',
            500,
            'falha_decifrar_chave',
        );
    }
}
