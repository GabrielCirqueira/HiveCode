<?php

declare(strict_types=1);

namespace App\Service\Cofre;

use App\DataObject\Cofre\AtualizarPoolDTO;
use App\Entity\PreferenciaDePool;
use App\Entity\Usuario;
use App\Exception\Catalogo\CatalogoException;
use App\Exception\Cofre\CofreException;
use App\Repository\ChaveDeProvedorRepository;
use App\Repository\PreferenciaDePoolRepository;
use App\Repository\ProvedorDoCatalogoRepository;

final class AtualizarPoolService
{
    public function __construct(
        private readonly ProvedorDoCatalogoRepository $provedorRepository,
        private readonly ChaveDeProvedorRepository $chaveRepository,
        private readonly PreferenciaDePoolRepository $preferenciaRepository,
        private readonly ObterPoolService $obterPoolService,
    ) {
    }

    /**
     * @return array{prontos: int, totalComChave: int, itens: list<array<string, mixed>>}
     */
    public function executar(Usuario $usuario, AtualizarPoolDTO $dto): array
    {
        $chavesAtivas = [];
        foreach ($this->chaveRepository->listarAtivasPorUsuario($usuario) as $chave) {
            $chavesAtivas[$chave->provedor()->slug()] = true;
        }

        $existentes = [];
        foreach ($this->preferenciaRepository->listarPorUsuario($usuario) as $pref) {
            $existentes[$pref->provedor()->slug()] = $pref;
        }

        $vistos = [];
        $ordem = 1;

        foreach ($dto->itens() as $item) {
            $slug = $item->provedorSlug();
            if (isset($vistos[$slug])) {
                continue;
            }
            $vistos[$slug] = true;

            $provedor = $this->provedorRepository->buscarAtivoPorSlug($slug);
            if (null === $provedor) {
                throw CatalogoException::provedorNaoEncontrado($slug);
            }

            $existente = $existentes[$slug] ?? null;
            $temChave = isset($chavesAtivas[$slug]);

            if ($item->isLigado() && !$temChave) {
                throw CofreException::provedorSemChaveParaLigar($provedor->nome());
            }

            $jaConfirmou = null !== $existente?->privacidadeConfirmadaEm();
            if ($item->isLigado() && $provedor->isPodeTreinar() && !$item->isConfirmarPrivacidade() && !$jaConfirmou) {
                throw CofreException::privacidadeNaoConfirmada($provedor->nome());
            }

            if (null !== $existente) {
                $existente->atualizar(
                    $item->modelo(),
                    $ordem,
                    $item->isLigado(),
                    $item->papeis(),
                    $item->isConfirmarPrivacidade(),
                );
            } else {
                $confirmadaEm = $item->isConfirmarPrivacidade() ? new \DateTimeImmutable() : null;
                $nova = new PreferenciaDePool(
                    $usuario,
                    $provedor,
                    $item->modelo(),
                    $ordem,
                    $item->isLigado(),
                    $item->papeis(),
                    $confirmadaEm,
                );
                $this->preferenciaRepository->salvar($nova, false);
            }
            ++$ordem;
        }

        foreach ($existentes as $slug => $pref) {
            if (!isset($vistos[$slug])) {
                $this->preferenciaRepository->remover($pref, false);
            }
        }

        $this->preferenciaRepository->flush();

        return $this->obterPoolService->executar($usuario);
    }
}
