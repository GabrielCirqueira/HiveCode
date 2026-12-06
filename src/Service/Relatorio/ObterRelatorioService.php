<?php

declare(strict_types=1);

namespace App\Service\Relatorio;

use App\Entity\RelatorioDeSessao;
use App\Entity\Usuario;
use App\Exception\Relatorio\RelatorioException;
use App\Repository\RelatorioDeSessaoRepository;

final class ObterRelatorioService
{
    public function __construct(
        private readonly RelatorioDeSessaoRepository $relatorios,
    ) {
    }

    public function executar(Usuario $usuario, string $uuid): RelatorioDeSessao
    {
        $relatorio = $this->relatorios->buscarPorUuidEUsuario($uuid, $usuario);
        if (null === $relatorio) {
            throw RelatorioException::naoEncontrado();
        }

        return $relatorio;
    }
}
