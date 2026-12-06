<?php

declare(strict_types=1);

namespace App\Serializer\Dispositivo;

use App\Entity\Dispositivo;

final class DispositivoSerializer
{
    /**
     * @return array<string, mixed>
     */
    public function serializar(Dispositivo $dispositivo, ?string $versaoAtualCli = null): array
    {
        $agora = new \DateTimeImmutable();
        $desatualizado = null !== $versaoAtualCli
            && '' !== $versaoAtualCli
            && version_compare($dispositivo->versaoDoCli(), $versaoAtualCli, '<');

        return [
            'uuid' => $dispositivo->uuid(),
            'nome' => $dispositivo->nome(),
            'sistema' => $dispositivo->sistema(),
            'versaoDoCli' => $dispositivo->versaoDoCli(),
            'prefixoVisivel' => $dispositivo->prefixoVisivel(),
            'ultimoAcessoEm' => $dispositivo->ultimoAcessoEm()?->format(\DateTimeInterface::ATOM),
            'criadoEm' => $dispositivo->criadoEm()->format(\DateTimeInterface::ATOM),
            'desatualizado' => $desatualizado,
            'inativoHaMaisDeSessentaDias' => $dispositivo->isInativoHaMaisDeSessentaDias($agora),
        ];
    }

    /**
     * @param list<Dispositivo> $dispositivos
     *
     * @return list<array<string, mixed>>
     */
    public function serializarLista(array $dispositivos, ?string $versaoAtualCli = null): array
    {
        return array_map(
            fn (Dispositivo $d): array => $this->serializar($d, $versaoAtualCli),
            $dispositivos,
        );
    }
}
