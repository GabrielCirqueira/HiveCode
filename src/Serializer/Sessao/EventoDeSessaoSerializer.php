<?php

declare(strict_types=1);

namespace App\Serializer\Sessao;

use App\Entity\EventoDeSessao;
use DateTimeInterface;

final class EventoDeSessaoSerializer
{
    /**
     * @param list<EventoDeSessao> $eventos
     *
     * @return list<array<string, mixed>>
     */
    public function serializarLista(array $eventos): array
    {
        return array_map($this->serializar(...), $eventos);
    }

    /**
     * @return array<string, mixed>
     */
    public function serializar(EventoDeSessao $evento): array
    {
        return [
            'sequencia' => $evento->sequencia(),
            'instante' => $evento->instante()->format(DateTimeInterface::ATOM),
            'tipo' => $evento->tipo(),
            'dados' => $evento->dados(),
        ];
    }
}
