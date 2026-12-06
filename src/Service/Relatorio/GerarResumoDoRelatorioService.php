<?php

declare(strict_types=1);

namespace App\Service\Relatorio;

use App\Entity\EventoDeSessao;
use App\Entity\SessaoRemota;
use App\Repository\EventoDeSessaoRepository;

final class GerarResumoDoRelatorioService
{
    public function __construct(
        private readonly EventoDeSessaoRepository $eventos,
    ) {
    }

    /**
     * @return array{resumo: array<string, mixed>, eventoEmFoco: ?int}
     */
    public function executar(SessaoRemota $sessao): array
    {
        $erro = $this->eventos->primeiroDoTipo($sessao, 'erro_ocorrido');
        $ferramenta = $this->eventos->ultimoDoTipo($sessao, 'ferramenta_concluida');
        $provedor = null !== $erro ? $this->eventos->provedorAntes($sessao, $erro->sequencia()) : null;

        return [
            'eventoEmFoco' => $erro?->sequencia(),
            'resumo' => [
                'contagens' => [
                    'eventos' => $sessao->totalDeEventos(),
                    'erros' => $sessao->erros(),
                ],
                'primeiroErro' => $this->erro($erro),
                'ultimaFerramenta' => $this->ferramenta($ferramenta),
                'provedorNoErro' => $this->provedor($provedor),
            ],
        ];
    }

    /**
     * @return array<string, mixed>|null
     */
    private function erro(?EventoDeSessao $evento): ?array
    {
        if (null === $evento) {
            return null;
        }

        return [
            'sequencia' => $evento->sequencia(),
            'mensagem' => $evento->dados()['mensagem'] ?? '',
        ];
    }

    /**
     * @return array<string, mixed>|null
     */
    private function ferramenta(?EventoDeSessao $evento): ?array
    {
        if (null === $evento) {
            return null;
        }

        return [
            'sequencia' => $evento->sequencia(),
            'nome' => $evento->dados()['nome'] ?? '',
        ];
    }

    /**
     * @return array<string, mixed>|null
     */
    private function provedor(?EventoDeSessao $evento): ?array
    {
        if (null === $evento) {
            return null;
        }

        return [
            'de' => $evento->dados()['de'] ?? '',
            'para' => $evento->dados()['para'] ?? '',
            'motivo' => $evento->dados()['motivo'] ?? '',
        ];
    }
}
