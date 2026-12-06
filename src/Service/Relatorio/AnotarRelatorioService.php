<?php

declare(strict_types=1);

namespace App\Service\Relatorio;

use App\Entity\AnotacaoDeRelatorio;
use App\Entity\Usuario;
use App\Exception\Relatorio\RelatorioException;
use App\Repository\AnotacaoDeRelatorioRepository;
use App\Repository\RelatorioDeSessaoRepository;

final class AnotarRelatorioService
{
    public function __construct(
        private readonly RelatorioDeSessaoRepository $relatorios,
        private readonly AnotacaoDeRelatorioRepository $anotacoes,
    ) {
    }

    public function executar(Usuario $usuario, string $uuid, string $texto, ?int $sequencia): AnotacaoDeRelatorio
    {
        if ('' === trim($texto)) {
            throw RelatorioException::notaVazia();
        }
        $relatorio = $this->relatorios->buscarPorUuidEUsuario($uuid, $usuario);
        if (null === $relatorio) {
            throw RelatorioException::naoEncontrado();
        }
        $anotacao = new AnotacaoDeRelatorio($relatorio, $texto, $sequencia);
        $this->anotacoes->salvar($anotacao);

        return $anotacao;
    }
}
