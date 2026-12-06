<?php

declare(strict_types=1);

namespace App\Exception\Catalogo;

use App\Interface\ExcecaoComCodigoInterface;

class CatalogoException extends \DomainException implements ExcecaoComCodigoInterface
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

    public static function provedorNaoEncontrado(string $slug): self
    {
        return new self(
            sprintf('O provedor "%s" não foi encontrado no catálogo.', $slug),
            404,
            'provedor_nao_encontrado',
        );
    }

    public static function arquivoDeCatalogoInvalido(string $motivo): self
    {
        return new self(
            sprintf('Não foi possível ler o catálogo de provedores: %s', $motivo),
            500,
            'catalogo_invalido',
        );
    }
}
