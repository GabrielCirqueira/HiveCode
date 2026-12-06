<?php

declare(strict_types=1);

namespace App\Exception\Dispositivo;

use App\Interface\ExcecaoComCodigoInterface;

class DispositivoException extends \DomainException implements ExcecaoComCodigoInterface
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

    public static function tokenInvalido(): self
    {
        return new self(
            'O token de vinculação informado é inválido. Gere um novo token no painel web.',
            401,
            'token_invalido',
        );
    }

    public static function tokenExpirado(): self
    {
        return new self(
            'O token de vinculação expirou. Gere um novo token no painel web e tente novamente.',
            401,
            'token_expirado',
        );
    }

    public static function tokenJaUtilizado(): self
    {
        return new self(
            'Este token de vinculação já foi utilizado ou substituído por um mais recente.',
            409,
            'token_ja_utilizado',
        );
    }

    public static function dispositivoNaoEncontrado(): self
    {
        return new self(
            'Nenhum dispositivo ativo foi encontrado com o identificador informado.',
            404,
            'dispositivo_nao_encontrado',
        );
    }

    public static function dispositivoRevogado(): self
    {
        return new self(
            'Este dispositivo foi revogado. Execute hivecode login para vincular novamente.',
            401,
            'dispositivo_revogado',
        );
    }

    public static function dispositivoExpirado(): self
    {
        return new self(
            'A credencial deste dispositivo expirou por inatividade. Execute hivecode login novamente.',
            401,
            'dispositivo_expirado',
        );
    }
}
