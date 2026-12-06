<?php

declare(strict_types=1);

namespace App\Exception\Conta;

use App\Interface\ExcecaoComCodigoInterface;

class ContaException extends \DomainException implements ExcecaoComCodigoInterface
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

    public static function emailJaCadastrado(): self
    {
        return new self(
            'Não foi possível concluir o cadastro com os dados informados.',
            409,
            'email_ja_cadastrado',
        );
    }

    public static function credenciaisInvalidas(): self
    {
        return new self(
            'E-mail ou senha inválidos.',
            401,
            'credenciais_invalidas',
        );
    }

    public static function sessaoExpirada(): self
    {
        return new self(
            'Sua sessão expirou. Entre novamente para continuar.',
            401,
            'sessao_expirada',
        );
    }

    public static function limiteDeTentativasAtingido(): self
    {
        return new self(
            'Muitas tentativas em pouco tempo. Aguarde alguns instantes antes de tentar novamente.',
            429,
            'limite_de_tentativas',
        );
    }
}
