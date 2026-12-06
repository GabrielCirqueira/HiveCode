<?php

declare(strict_types=1);

namespace App\Service\Relatorio;

use App\Entity\RelatorioDeSessao;
use App\Entity\Usuario;
use App\Enum\CausaDoRelatorio;
use App\Enum\EstadoDoRelatorio;
use App\Exception\Relatorio\RelatorioException;
use App\Repository\RelatorioDeSessaoRepository;

final class MudarEstadoDoRelatorioService
{
    public function __construct(
        private readonly RelatorioDeSessaoRepository $relatorios,
    ) {
    }

    public function executar(Usuario $usuario, string $uuid, ?string $estado, ?string $causa): RelatorioDeSessao
    {
        $relatorio = $this->relatorios->buscarPorUuidEUsuario($uuid, $usuario);
        if (null === $relatorio) {
            throw RelatorioException::naoEncontrado();
        }
        $relatorio->mudarEstado($this->estado($estado, $relatorio), $this->causa($causa));
        $this->relatorios->flush();

        return $relatorio;
    }

    private function estado(?string $valor, RelatorioDeSessao $relatorio): EstadoDoRelatorio
    {
        if (null === $valor || '' === $valor) {
            return $relatorio->estado();
        }
        $estado = EstadoDoRelatorio::tryFrom($valor);
        if (null === $estado) {
            throw RelatorioException::estadoInvalido();
        }

        return $estado;
    }

    private function causa(?string $valor): ?CausaDoRelatorio
    {
        if (null === $valor || '' === $valor) {
            return null;
        }
        $causa = CausaDoRelatorio::tryFrom($valor);
        if (null === $causa) {
            throw RelatorioException::causaInvalida();
        }

        return $causa;
    }
}
