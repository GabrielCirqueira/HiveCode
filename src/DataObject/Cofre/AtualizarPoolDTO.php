<?php

declare(strict_types=1);

namespace App\DataObject\Cofre;

use Symfony\Component\Validator\Constraints as Assert;

final readonly class AtualizarPoolDTO
{
    /**
     * @param list<ItemDoPoolDTO> $itens
     */
    public function __construct(
        #[Assert\Valid]
        private array $itens = [],
    ) {
    }

    /** @return list<ItemDoPoolDTO> */
    public function itens(): array
    {
        return $this->itens;
    }
}
