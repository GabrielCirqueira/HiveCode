<?php

declare(strict_types=1);

namespace App\Service\Catalogo;

use App\DataObject\Catalogo\ResultadoImportacaoCatalogoDTO;
use App\Entity\ModeloDoCatalogo;
use App\Entity\ProvedorDoCatalogo;
use App\Enum\FormatoDeProvedor;
use App\Enum\PlanoDeProvedor;
use App\Enum\PrivacidadeDeProvedor;
use App\Infra\Catalogo\LeitorDeCatalogoLocal;
use App\Repository\ProvedorDoCatalogoRepository;

final class ImportarCatalogoService
{
    public function __construct(
        private readonly LeitorDeCatalogoLocal $leitorDeCatalogo,
        private readonly ProvedorDoCatalogoRepository $provedorRepository,
    ) {
    }

    public function executar(): ResultadoImportacaoCatalogoDTO
    {
        $itens = $this->leitorDeCatalogo->lerProvedores();
        $criados = 0;
        $atualizados = 0;
        $totalModelos = 0;

        foreach ($itens as $dados) {
            $slug = mb_strtolower(trim((string) ($dados['slug'] ?? '')));
            if ('' === $slug) {
                continue;
            }

            $existente = $this->provedorRepository->buscarPorSlug($slug);
            $verificadoEm = new \DateTimeImmutable((string) ($dados['verificadoEm'] ?? 'today'));
            $passoAPasso = $this->normalizarPassoAPasso($dados['passoAPasso'] ?? []);
            $padraoDaChave = isset($dados['padraoDaChave']) && is_string($dados['padraoDaChave'])
                ? $dados['padraoDaChave']
                : null;

            if (null === $existente) {
                $provedor = new ProvedorDoCatalogo(
                    $slug,
                    (string) ($dados['nome'] ?? $slug),
                    (string) ($dados['urlCadastro'] ?? ''),
                    (string) ($dados['urlChaves'] ?? ''),
                    (string) ($dados['urlDocumentacao'] ?? ''),
                    (string) ($dados['urlBaseApi'] ?? ''),
                    FormatoDeProvedor::from((string) ($dados['formato'] ?? 'openai')),
                    PlanoDeProvedor::from((string) ($dados['plano'] ?? 'gratis')),
                    (string) ($dados['limitesResumo'] ?? ''),
                    (string) ($dados['resetDeCota'] ?? 'Rolante'),
                    PrivacidadeDeProvedor::from((string) ($dados['privacidade'] ?? 'nao_treina')),
                    (bool) ($dados['exigeCartao'] ?? false),
                    (bool) ($dados['exigeTelefone'] ?? false),
                    (int) ($dados['qualidadeParaCodigo'] ?? 99),
                    $padraoDaChave,
                    (string) ($dados['notas'] ?? ''),
                    $passoAPasso,
                    $verificadoEm,
                    (bool) ($dados['ativo'] ?? true),
                );
                ++$criados;
            } else {
                $provedor = $existente->atualizarDados(
                    (string) ($dados['nome'] ?? $slug),
                    (string) ($dados['urlCadastro'] ?? ''),
                    (string) ($dados['urlChaves'] ?? ''),
                    (string) ($dados['urlDocumentacao'] ?? ''),
                    (string) ($dados['urlBaseApi'] ?? ''),
                    FormatoDeProvedor::from((string) ($dados['formato'] ?? 'openai')),
                    PlanoDeProvedor::from((string) ($dados['plano'] ?? 'gratis')),
                    (string) ($dados['limitesResumo'] ?? ''),
                    (string) ($dados['resetDeCota'] ?? 'Rolante'),
                    PrivacidadeDeProvedor::from((string) ($dados['privacidade'] ?? 'nao_treina')),
                    (bool) ($dados['exigeCartao'] ?? false),
                    (bool) ($dados['exigeTelefone'] ?? false),
                    (int) ($dados['qualidadeParaCodigo'] ?? 99),
                    $padraoDaChave,
                    (string) ($dados['notas'] ?? ''),
                    $passoAPasso,
                    $verificadoEm,
                    (bool) ($dados['ativo'] ?? true),
                );
                $provedor->limparModelos();
                ++$atualizados;
            }

            $modelosRaw = isset($dados['modelos']) && is_array($dados['modelos']) ? $dados['modelos'] : [];
            foreach ($modelosRaw as $modeloDados) {
                if (!is_array($modeloDados)) {
                    continue;
                }
                $provedor->adicionarModelo(new ModeloDoCatalogo(
                    $provedor,
                    (string) ($modeloDados['idDoModelo'] ?? ''),
                    (string) ($modeloDados['nome'] ?? ''),
                    (int) ($modeloDados['contexto'] ?? 32768),
                    (bool) ($modeloDados['suportaFerramentas'] ?? true),
                    (bool) ($modeloDados['gratis'] ?? true),
                    isset($modeloDados['precoEntradaPorMilhao']) ? (float) $modeloDados['precoEntradaPorMilhao'] : null,
                    isset($modeloDados['precoSaidaPorMilhao']) ? (float) $modeloDados['precoSaidaPorMilhao'] : null,
                    isset($modeloDados['notaDeCodigo']) ? (float) $modeloDados['notaDeCodigo'] : null,
                    isset($modeloDados['fonteDaNota']) ? (string) $modeloDados['fonteDaNota'] : null,
                ));
                ++$totalModelos;
            }

            $this->provedorRepository->salvar($provedor, false);
        }

        $this->provedorRepository->flush();

        return new ResultadoImportacaoCatalogoDTO($criados, $atualizados, $totalModelos);
    }

    /**
     * @return list<string>
     */
    private function normalizarPassoAPasso(mixed $bruto): array
    {
        if (!is_array($bruto)) {
            return [];
        }

        return array_values(array_map(static fn (mixed $item): string => (string) $item, $bruto));
    }
}
