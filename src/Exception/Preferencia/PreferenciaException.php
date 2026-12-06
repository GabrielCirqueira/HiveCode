<?php

declare(strict_types=1);

namespace App\Exception\Preferencia;

use App\Interface\ExcecaoComCodigoInterface;

class PreferenciaException extends \DomainException implements ExcecaoComCodigoInterface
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

    public static function valorInvalido(string $chave): self
    {
        return new self(sprintf('Valor inválido para %s.', $chave), 422, 'preferencia_invalida');
    }
}
