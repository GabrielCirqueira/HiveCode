<?php

declare(strict_types=1);

namespace App\DataObject\Cofre;

use Symfony\Component\Validator\Constraints as Assert;

final readonly class GuardarChaveDTO
{
    public function __construct(
        #[Assert\NotBlank(message: 'O provedor é obrigatório.')]
        #[Assert\Length(max: 64, maxMessage: 'Identificador de provedor inválido.')]
        private string $provedorSlug,
        #[Assert\NotBlank(message: 'A chave de API é obrigatória.')]
        #[Assert\Length(
            min: 8,
            max: 512,
            minMessage: 'A chave de API parece curta demais.',
            maxMessage: 'A chave de API excede o tamanho máximo suportado.',
        )]
        private string $chave,
        #[Assert\Length(max: 120, maxMessage: 'O rótulo deve ter no máximo 120 caracteres.')]
        private string $rotulo = '',
        private bool $verificarAgora = true,
    ) {
    }

    public function provedorSlug(): string
    {
        return mb_strtolower(trim($this->provedorSlug));
    }

    public function chave(): string
    {
        return trim($this->chave);
    }

    public function rotulo(): string
    {
        return trim($this->rotulo);
    }

    public function isVerificarAgora(): bool
    {
        return $this->verificarAgora;
    }
}
