<?php

declare(strict_types=1);

namespace App\DataObject\Conta;

use Symfony\Component\Validator\Constraints as Assert;

final readonly class CadastrarContaDTO
{
    public function __construct(
        #[Assert\NotBlank(message: 'O nome é obrigatório.')]
        #[Assert\Length(
            min: 2,
            max: 255,
            minMessage: 'O nome deve ter no mínimo 2 caracteres.',
            maxMessage: 'O nome deve ter no máximo 255 caracteres.',
        )]
        private string $nome,
        #[Assert\NotBlank(message: 'O e-mail é obrigatório.')]
        #[Assert\Email(message: 'Informe um endereço de e-mail válido.')]
        #[Assert\Length(max: 180, maxMessage: 'O e-mail deve ter no máximo 180 caracteres.')]
        private string $email,
        #[Assert\NotBlank(message: 'A senha é obrigatória.')]
        #[Assert\Length(
            min: 10,
            max: 128,
            minMessage: 'A senha deve ter no mínimo 10 caracteres.',
            maxMessage: 'A senha deve ter no máximo 128 caracteres.',
        )]
        private string $senha,
    ) {
    }

    public function nome(): string
    {
        return trim($this->nome);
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
