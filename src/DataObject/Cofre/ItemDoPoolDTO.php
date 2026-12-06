<?php

declare(strict_types=1);

namespace App\DataObject\Cofre;

use Symfony\Component\Validator\Constraints as Assert;

final readonly class ItemDoPoolDTO
{
    /**
     * @param list<string> $papeis
     */
    public function __construct(
        #[Assert\NotBlank(message: 'O provedor é obrigatório.')]
        #[Assert\Length(max: 64)]
        private string $provedorSlug,
        #[Assert\NotBlank(message: 'O modelo é obrigatório.')]
        #[Assert\Length(max: 160)]
        private string $modelo,
        #[Assert\Positive(message: 'A ordem deve ser maior que zero.')]
        private int $ordem,
        private bool $ligado,
        #[Assert\All([new Assert\Choice(choices: ['editar', 'explorar', 'compactar'])])]
        private array $papeis = ['editar', 'explorar', 'compactar'],
        private bool $confirmarPrivacidade = false,
    ) {
    }

    public function provedorSlug(): string
    {
        return mb_strtolower(trim($this->provedorSlug));
    }

    public function modelo(): string
    {
        return trim($this->modelo);
    }

    public function ordem(): int
    {
        return $this->ordem;
    }

    public function isLigado(): bool
    {
        return $this->ligado;
    }

    /** @return list<string> */
    public function papeis(): array
    {
        return [] !== $this->papeis ? array_values(array_unique($this->papeis)) : ['editar', 'explorar', 'compactar'];
    }

    public function isConfirmarPrivacidade(): bool
    {
        return $this->confirmarPrivacidade;
    }
}
