<?php

declare(strict_types=1);

namespace App\Serializer\Sessao;

use App\Entity\SessaoRemota;
use DateTimeImmutable;
use DateTimeInterface;

final class SessaoSerializer
{
    /**
     * @param list<SessaoRemota> $sessoes
     *
     * @return list<array<string, mixed>>
     */
    public function serializarLista(array $sessoes, DateTimeImmutable $agora): array
    {
        return array_map(fn (SessaoRemota $sessao): array => $this->serializar($sessao, $agora), $sessoes);
    }

    /**
     * @return array<string, mixed>
     */
    public function serializar(SessaoRemota $sessao, DateTimeImmutable $agora): array
    {
        $fim = $sessao->encerradaEm() ?? $agora;

        return [
            'uuid' => $sessao->uuid(),
            'titulo' => $sessao->titulo() ?? 'Sessão sem título',
            'projeto' => $sessao->projeto(),
            'dispositivo' => $sessao->dispositivo()->nome(),
            'inicio' => $sessao->iniciadaEm()->format(DateTimeInterface::ATOM),
            'encerradaEm' => $sessao->encerradaEm()?->format(DateTimeInterface::ATOM),
            'duracaoSegundos' => max(0, $fim->getTimestamp() - $sessao->iniciadaEm()->getTimestamp()),
            'estado' => $sessao->estado()->value,
            'provedores' => $sessao->provedoresUsados(),
            'mensagens' => $sessao->mensagens(),
            'ferramentas' => $sessao->ferramentas(),
            'erros' => $sessao->erros(),
            'tokens' => $sessao->tokens(),
            'temErro' => $sessao->temErro(),
            'aoVivo' => $sessao->isAoVivo($agora),
        ];
    }
}
