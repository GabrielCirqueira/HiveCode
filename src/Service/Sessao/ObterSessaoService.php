<?php

declare(strict_types=1);

namespace App\Service\Sessao;

use App\Entity\SessaoRemota;
use App\Entity\Usuario;
use App\Exception\Sessao\SessaoException;
use App\Repository\SessaoRemotaRepository;

final class ObterSessaoService
{
    public function __construct(
        private readonly SessaoRemotaRepository $sessoes,
    ) {
    }

    public function executar(Usuario $usuario, string $uuid): SessaoRemota
    {
        $sessao = $this->sessoes->buscarPorUuidEUsuario($uuid, $usuario);
        if (null === $sessao) {
            throw SessaoException::sessaoNaoEncontrada();
        }

        return $sessao;
    }
}
