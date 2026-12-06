<?php

declare(strict_types=1);

namespace App\DataObject\Sessao;

final readonly class FiltroDeSessoes
{
    public function __construct(
        private ?string $projeto,
        private ?string $provedor,
        private ?string $estado,
        private ?string $desde,
        private ?string $ate,
        private ?string $texto,
        private ?string $cursor,
        private int $limite,
    ) {
    }

    public function projeto(): ?string
    {
        return $this->vazio($this->projeto);
    }

    public function provedor(): ?string
    {
        return $this->vazio($this->provedor);
    }

    public function estado(): ?string
    {
        return $this->vazio($this->estado);
    }

    public function desde(): ?string
    {
        return $this->vazio($this->desde);
    }

    public function ate(): ?string
    {
        return $this->vazio($this->ate);
    }

    public function texto(): ?string
    {
        return $this->vazio($this->texto);
    }

    public function cursor(): ?string
    {
        return $this->vazio($this->cursor);
    }

    public function limite(): int
    {
        return max(1, min(50, $this->limite));
    }

    private function vazio(?string $valor): ?string
    {
        if (null === $valor) {
            return null;
        }
        $limpo = trim($valor);

        return '' === $limpo ? null : $limpo;
    }
}
