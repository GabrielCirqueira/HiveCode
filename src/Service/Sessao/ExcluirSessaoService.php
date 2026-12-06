<?php

declare(strict_types=1);

namespace App\Service\Sessao;

use App\Entity\Usuario;
use App\Exception\Sessao\SessaoException;
use App\Repository\SessaoRemotaRepository;

final class ExcluirSessaoService
{
    public function __construct(
        private readonly SessaoRemotaRepository $sessoes,
    ) {
    }

    public function executar(Usuario $usuario, string $uuid): void
    {
        $sessao = $this->sessoes->buscarPorUuidEUsuario($uuid, $usuario);
        if (null === $sessao) {
            throw SessaoException::sessaoNaoEncontrada();
        }
        $this->sessoes->excluir($sessao);
    }
}
