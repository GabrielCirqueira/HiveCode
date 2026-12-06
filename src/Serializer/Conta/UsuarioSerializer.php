<?php

declare(strict_types=1);

namespace App\Serializer\Conta;

use App\Entity\Usuario;

final class UsuarioSerializer
{
    /**
     * @return array{uuid: string, nome: string, email: string, criadoEm: string}
     */
    public function serializar(Usuario $usuario): array
    {
        return [
            'uuid' => $usuario->uuid(),
            'nome' => $usuario->nome(),
            'email' => $usuario->email(),
            'criadoEm' => $usuario->criadoEm()->format(\DateTimeInterface::ATOM),
        ];
    }
}
