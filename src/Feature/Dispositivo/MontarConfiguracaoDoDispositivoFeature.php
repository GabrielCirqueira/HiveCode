<?php

declare(strict_types=1);

namespace App\Feature\Dispositivo;

use App\DataObject\Cofre\ChaveReveladaDTO;
use App\Entity\Dispositivo;
use App\Entity\PreferenciaDePool;
use App\Entity\ProvedorDoCatalogo;
use App\Repository\PreferenciaDePoolRepository;
use App\Repository\PreferenciaDoCliRepository;
use App\Service\Cofre\RevelarChavesParaDispositivoService;

final class MontarConfiguracaoDoDispositivoFeature
{
    public function __construct(
        private readonly RevelarChavesParaDispositivoService $revelarChavesService,
        private readonly PreferenciaDePoolRepository $preferenciaRepository,
        private readonly PreferenciaDoCliRepository $preferenciaDoCliRepository,
    ) {
    }

    /**
     * @return array{
     *     versao: string,
     *     etag: string,
     *     provedores: list<array<string, mixed>>,
     *     preferencias: array<string, mixed>
     * }
     */
    public function executar(Dispositivo $dispositivo): array
    {
        $usuario = $dispositivo->usuario();
        $chaves = $this->revelarChavesService->executar($usuario);
        $preferencias = $this->indexarPreferencias($this->preferenciaRepository->listarPorUsuario($usuario));

        usort(
            $chaves,
            static function (ChaveReveladaDTO $a, ChaveReveladaDTO $b) use ($preferencias): int {
                $prefA = $preferencias[$a->provedor()->slug()] ?? null;
                $prefB = $preferencias[$b->provedor()->slug()] ?? null;
                $ordemA = $prefA?->ordem() ?? (1000 + $a->provedor()->qualidadeParaCodigo());
                $ordemB = $prefB?->ordem() ?? (1000 + $b->provedor()->qualidadeParaCodigo());

                return [$ordemA, $a->provedor()->qualidadeParaCodigo()]
                    <=> [$ordemB, $b->provedor()->qualidadeParaCodigo()];
            },
        );

        $provedores = [];
        $prioridade = 1;

        foreach ($chaves as $item) {
            $provedor = $item->provedor();
            if (!$provedor->isAtivo()) {
                continue;
            }

            $pref = $preferencias[$provedor->slug()] ?? null;
            $provedores[] = $this->montarItem($provedor, $item->chaveEmClaro(), $prioridade, $pref);
            ++$prioridade;
        }

        $preferenciasCli = $this->preferenciaDoCliRepository->buscarPorUsuario($usuario)?->valores() ?? [];
        $hash = hash('sha256', (string) json_encode([$provedores, $preferenciasCli], JSON_THROW_ON_ERROR));

        return [
            'versao' => substr($hash, 0, 12),
            'etag' => sprintf('"%s"', substr($hash, 0, 24)),
            'provedores' => $provedores,
            'preferencias' => $preferenciasCli,
        ];
    }

    /**
     * @param list<PreferenciaDePool> $preferencias
     *
     * @return array<string, PreferenciaDePool>
     */
    private function indexarPreferencias(array $preferencias): array
    {
        $mapa = [];
        foreach ($preferencias as $pref) {
            $mapa[$pref->provedor()->slug()] = $pref;
        }

        return $mapa;
    }

    /**
     * @return array<string, mixed>
     */
    private function montarItem(
        ProvedorDoCatalogo $provedor,
        string $chaveEmClaro,
        int $prioridade,
        ?PreferenciaDePool $pref,
    ): array {
        $modeloPadrao = $provedor->modeloPadrao();
        $modeloId = $pref?->modelo() ?? ($modeloPadrao?->idDoModelo() ?? $provedor->slug());
        $ligado = null !== $pref ? $pref->isLigado() : !$provedor->isPodeTreinar();

        return [
            'slug' => $provedor->slug(),
            'urlBase' => $provedor->urlBaseApi(),
            'formato' => $provedor->formato()->value,
            'modelo' => $modeloId,
            'chave' => $chaveEmClaro,
            'prioridade' => $prioridade,
            'ligado' => $ligado,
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
