<?php

declare(strict_types=1);

namespace App\DataObject\Conta;

use Symfony\Component\Validator\Constraints as Assert;

final readonly class EntrarDTO
{
    public function __construct(
        #[Assert\NotBlank(message: 'O e-mail é obrigatório.')]
        #[Assert\Email(message: 'Informe um endereço de e-mail válido.')]
        private string $email,
        #[Assert\NotBlank(message: 'A senha é obrigatória.')]
        private string $senha,
    ) {
    }

    public function email(): string
    {
        return mb_strtolower(trim($this->email));
    }

    public function senha(): string
    {
        return $this->senha;
    }
}
