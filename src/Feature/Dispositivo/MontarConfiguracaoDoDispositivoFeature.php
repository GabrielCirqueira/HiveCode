<?php

declare(strict_types=1);

namespace App\Feature\Dispositivo;

use App\DataObject\Cofre\ChaveReveladaDTO;
use App\Entity\Dispositivo;
use App\Entity\ProvedorDoCatalogo;
use App\Service\Cofre\RevelarChavesParaDispositivoService;

final class MontarConfiguracaoDoDispositivoFeature
{
    public function __construct(
        private readonly RevelarChavesParaDispositivoService $revelarChavesService,
    ) {
    }

    /**
     * @return array{versao: string, etag: string, provedores: list<array<string, mixed>>}
     */
    public function executar(Dispositivo $dispositivo): array
    {
        $chaves = $this->revelarChavesService->executar($dispositivo->usuario());

        usort(
            $chaves,
            static fn (ChaveReveladaDTO $a, ChaveReveladaDTO $b): int => $a->provedor()->qualidadeParaCodigo() <=> $b->provedor()->qualidadeParaCodigo(),
        );

        $provedores = [];
        $prioridade = 1;

        foreach ($chaves as $item) {
            $provedor = $item->provedor();
            if (!$provedor->isAtivo()) {
                continue;
            }

            $provedores[] = $this->montarItem($provedor, $item->chaveEmClaro(), $prioridade);
            ++$prioridade;
        }

        $hash = hash('sha256', (string) json_encode($provedores, JSON_THROW_ON_ERROR));

        return [
            'versao' => substr($hash, 0, 12),
            'etag' => sprintf('"%s"', substr($hash, 0, 24)),
            'provedores' => $provedores,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function montarItem(ProvedorDoCatalogo $provedor, string $chaveEmClaro, int $prioridade): array
    {
        $modeloPadrao = $provedor->modeloPadrao();

        return [
            'slug' => $provedor->slug(),
            'urlBase' => $provedor->urlBaseApi(),
            'formato' => $provedor->formato()->value,
            'modelo' => $modeloPadrao?->idDoModelo() ?? $provedor->slug(),
            'chave' => $chaveEmClaro,
            'prioridade' => $prioridade,
            'ligado' => !$provedor->isPodeTreinar(),
            'privacidade' => $provedor->privacidade()->value,
            'suportaFerramentas' => $modeloPadrao?->isSuportaFerramentas() ?? true,
            'contexto' => $modeloPadrao?->contexto() ?? 64000,
            'limites' => [
                'resumo' => $provedor->limitesResumo(),
                'resetDeCota' => $provedor->resetDeCota(),
            ],
        ];
    }
}
