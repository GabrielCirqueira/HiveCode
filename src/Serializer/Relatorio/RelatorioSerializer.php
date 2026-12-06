<?php

declare(strict_types=1);

namespace App\Serializer\Relatorio;

use App\Entity\AnotacaoDeRelatorio;
use App\Entity\RelatorioDeSessao;
use DateTimeInterface;

final class RelatorioSerializer
{
    /**
     * @param list<RelatorioDeSessao> $relatorios
     *
     * @return list<array<string, mixed>>
     */
    public function serializarLista(array $relatorios): array
    {
        return array_map($this->serializar(...), $relatorios);
    }

    /**
     * @param list<AnotacaoDeRelatorio> $anotacoes
     *
     * @return array<string, mixed>
     */
    public function serializarDetalhe(RelatorioDeSessao $relatorio, array $anotacoes): array
    {
        return [
            ...$this->serializar($relatorio),
            'anotacoes' => array_map($this->serializarAnotacao(...), $anotacoes),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function serializar(RelatorioDeSessao $relatorio): array
    {
        return [
            'uuid' => $relatorio->uuid(),
            'sessaoUuid' => $relatorio->sessao()->uuid(),
            'titulo' => $relatorio->titulo(),
            'nota' => $relatorio->nota(),
            'estado' => $relatorio->estado()->value,
            'causa' => $relatorio->causa()?->value,
            'eventoEmFoco' => $relatorio->eventoEmFoco(),
            'resumo' => $relatorio->resumo(),
            'criadoEm' => $relatorio->criadoEm()->format(DateTimeInterface::ATOM),
            'resolvidoEm' => $relatorio->resolvidoEm()?->format(DateTimeInterface::ATOM),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function serializarAnotacao(AnotacaoDeRelatorio $anotacao): array
    {
        return [
            'uuid' => $anotacao->uuid(),
            'sequenciaDoEvento' => $anotacao->sequenciaDoEvento(),
            'texto' => $anotacao->texto(),
            'criadoEm' => $anotacao->criadoEm()->format(DateTimeInterface::ATOM),
        ];
    }
}
