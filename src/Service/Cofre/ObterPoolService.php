<?php

declare(strict_types=1);

namespace App\Service\Cofre;

use App\Entity\ChaveDeProvedor;
use App\Entity\PreferenciaDePool;
use App\Entity\Usuario;
use App\Repository\ChaveDeProvedorRepository;
use App\Repository\PreferenciaDePoolRepository;
use App\Repository\ProvedorDoCatalogoRepository;

final class ObterPoolService
{
    public function __construct(
        private readonly ProvedorDoCatalogoRepository $provedorRepository,
        private readonly ChaveDeProvedorRepository $chaveRepository,
        private readonly PreferenciaDePoolRepository $preferenciaRepository,
    ) {
    }

    /**
     * @return array{prontos: int, totalComChave: int, itens: list<array<string, mixed>>}
     */
    public function executar(Usuario $usuario): array
    {
        $provedores = $this->provedorRepository->listarAtivosOrdenados();
        $chavesPorSlug = $this->indexarChaves($this->chaveRepository->listarAtivasPorUsuario($usuario));
        $prefsPorSlug = $this->indexarPreferencias($this->preferenciaRepository->listarPorUsuario($usuario));

        $itens = [];
        $ordemPadrao = 1000;

        foreach ($provedores as $provedor) {
            $slug = $provedor->slug();
            $chave = $chavesPorSlug[$slug] ?? null;
            $pref = $prefsPorSlug[$slug] ?? null;
            $temChave = null !== $chave;
            $modeloPadrao = $provedor->modeloPadrao()?->idDoModelo() ?? $slug;

            $ligadoPadrao = $temChave && !$provedor->isPodeTreinar();
            $ligado = null !== $pref ? ($pref->isLigado() && $temChave) : $ligadoPadrao;

            $itens[] = [
                'provedorSlug' => $slug,
                'provedorNome' => $provedor->nome(),
                'plano' => $provedor->plano()->value,
                'privacidade' => $provedor->privacidade()->value,
                'podeTreinar' => $provedor->isPodeTreinar(),
                'privacidadeConfirmada' => null !== $pref?->privacidadeConfirmadaEm(),
                'qualidadeParaCodigo' => $provedor->qualidadeParaCodigo(),
                'temChave' => $temChave,
                'estadoDaChave' => $chave?->estado()->value,
                'modelo' => $pref?->modelo() ?? $modeloPadrao,
                'modelosDisponiveis' => array_values(array_map(
                    static fn ($m) => ['id' => $m->idDoModelo(), 'nome' => $m->nome(), 'contexto' => $m->contexto()],
                    $provedor->modelos()->toArray(),
                )),
                'ordem' => $pref?->ordem() ?? ($temChave ? $provedor->qualidadeParaCodigo() * 100 : ++$ordemPadrao),
                'ligado' => $ligado,
                'papeis' => $pref?->papeis() ?? ['editar', 'explorar', 'compactar'],
            ];
        }

        usort(
            $itens,
            static fn (array $a, array $b): int => [$a['ordem'], $a['qualidadeParaCodigo'], $a['provedorNome']]
                <=> [$b['ordem'], $b['qualidadeParaCodigo'], $b['provedorNome']],
        );

        foreach ($itens as $indice => &$item) {
            $item['ordem'] = $indice + 1;
        }
        unset($item);

        $prontos = count(array_filter($itens, static fn (array $i): bool => $i['temChave'] && $i['ligado']));
        $totalComChave = count(array_filter($itens, static fn (array $i): bool => $i['temChave']));

        return [
            'prontos' => $prontos,
            'totalComChave' => $totalComChave,
            'itens' => $itens,
        ];
    }

    /**
     * @param list<ChaveDeProvedor> $chaves
     *
     * @return array<string, ChaveDeProvedor>
     */
    private function indexarChaves(array $chaves): array
    {
        $mapa = [];
        foreach ($chaves as $chave) {
            $mapa[$chave->provedor()->slug()] = $chave;
        }

        return $mapa;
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
}
