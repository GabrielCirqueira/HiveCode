<?php

declare(strict_types=1);

namespace App\DataObject\Sessao;

use Symfony\Component\Validator\Constraints as Assert;

final readonly class AtualizarMetadadosDaSessaoDTO
{
    public function __construct(
        #[Assert\Length(max: 180, maxMessage: 'O título deve ter no máximo 180 caracteres.')]
        private ?string $titulo = null,
        #[Assert\Length(max: 180, maxMessage: 'O projeto deve ter no máximo 180 caracteres.')]
        private ?string $projeto = null,
        private ?string $encerradaEm = null,
        #[Assert\Choice(
            choices: ['ativa', 'encerrada', 'relatada'],
            message: 'O estado da sessão é inválido.',
        )]
        private ?string $estado = null,
        #[Assert\Choice(choices: ['sincronizada', 'relatorio'], message: 'A origem da sessão é inválida.')]
        private ?string $origem = null,
    ) {
    }

    public function titulo(): ?string
    {
        return $this->titulo;
    }

    public function projeto(): ?string
    {
        return $this->projeto;
    }

    public function encerradaEm(): ?string
    {
        return $this->encerradaEm;
    }

    public function estado(): ?string
    {
        return $this->estado;
    }

    public function origem(): ?string
    {
        return $this->origem;
    }
}
