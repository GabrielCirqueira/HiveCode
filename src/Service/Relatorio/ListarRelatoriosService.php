<?php

declare(strict_types=1);

namespace App\Service\Relatorio;

use App\Entity\RelatorioDeSessao;
use App\Entity\Usuario;
use App\Repository\RelatorioDeSessaoRepository;

final class ListarRelatoriosService
{
    public function __construct(
        private readonly RelatorioDeSessaoRepository $relatorios,
    ) {
    }

    /**
     * @return list<RelatorioDeSessao>
     */
    public function executar(Usuario $usuario, ?string $estado, ?string $causa): array
    {
        return $this->relatorios->listar($usuario, $estado, $causa);
    }
}
