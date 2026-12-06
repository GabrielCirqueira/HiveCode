<?php

declare(strict_types=1);

namespace App\DataObject\Dispositivo;

use Symfony\Component\Validator\Constraints as Assert;

final readonly class RenomearDispositivoDTO
{
    public function __construct(
        #[Assert\NotBlank(message: 'O novo nome do dispositivo é obrigatório.')]
        #[Assert\Length(
            min: 2,
            max: 120,
            minMessage: 'O nome deve ter no mínimo 2 caracteres.',
            maxMessage: 'O nome deve ter no máximo 120 caracteres.',
        )]
        private string $nome,
    ) {
    }

    public function nome(): string
    {
        return trim($this->nome);
    }
}
