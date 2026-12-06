<?php

declare(strict_types=1);

namespace App\Serializer\Cofre;

use App\Entity\ChaveDeProvedor;

final class ChaveDeProvedorSerializer
{
    /**
     * @return array<string, mixed>
     */
    public function serializar(ChaveDeProvedor $chave): array
    {
        return [
            'uuid' => $chave->uuid(),
            'provedorSlug' => $chave->provedor()->slug(),
            'provedorNome' => $chave->provedor()->nome(),
            'rotulo' => $chave->rotulo(),
            'mascara' => $chave->mascara(),
            'ultimosQuatro' => $chave->ultimosQuatro(),
            'estado' => $chave->estado()->value,
            'ultimaMensagemVerificacao' => $chave->ultimaMensagemVerificacao(),
            'verificadaEm' => $chave->verificadaEm()?->format(\DateTimeInterface::ATOM),
            'criadoEm' => $chave->criadoEm()->format(\DateTimeInterface::ATOM),
        ];
    }

    /**
     * @param list<ChaveDeProvedor> $chaves
     *
     * @return list<array<string, mixed>>
     */
    public function serializarLista(array $chaves): array
    {
        return array_map(fn (ChaveDeProvedor $c): array => $this->serializar($c), $chaves);
    }
}
