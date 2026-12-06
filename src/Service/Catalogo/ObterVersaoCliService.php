<?php

declare(strict_types=1);

namespace App\Service\Catalogo;

use App\Infra\Catalogo\LeitorDeManifestoCli;

final class ObterVersaoCliService
{
    public function __construct(
        private readonly LeitorDeManifestoCli $leitorDeManifesto,
    ) {
    }

    /**
     * @return array<string, mixed>
     */
    public function executar(): array
    {
        return $this->leitorDeManifesto->lerManifesto();
    }
}
