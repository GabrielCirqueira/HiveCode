<?php

declare(strict_types=1);

namespace App\DataObject\Dispositivo;

use Symfony\Component\Validator\Constraints as Assert;

final readonly class ParearDispositivoDTO
{
    public function __construct(
        #[Assert\NotBlank(message: 'O token de vinculação é obrigatório.')]
        #[Assert\Regex(
            pattern: '/^HIVE-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/i',
            message: 'Informe um token válido no formato HIVE-XXXX-XXXX.',
        )]
        private string $token,
        #[Assert\NotBlank(message: 'O nome do dispositivo é obrigatório.')]
        #[Assert\Length(min: 1, max: 120, maxMessage: 'O nome do dispositivo deve ter no máximo 120 caracteres.')]
        private string $nome,
        #[Assert\NotBlank(message: 'O sistema operacional é obrigatório.')]
        #[Assert\Length(max: 80)]
        private string $sistema,
        #[Assert\NotBlank(message: 'A versão do CLI é obrigatória.')]
        #[Assert\Length(max: 32)]
        private string $versaoDoCli,
    ) {
    }

    public function token(): string
    {
        return strtoupper(trim($this->token));
    }

    public function nome(): string
    {
        return trim($this->nome);
    }

    public function sistema(): string
    {
        return trim($this->sistema);
    }

    public function versaoDoCli(): string
    {
        return trim($this->versaoDoCli);
    }
}
