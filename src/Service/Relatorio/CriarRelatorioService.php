<?php

declare(strict_types=1);

namespace App\Service\Relatorio;

use App\Entity\RelatorioDeSessao;
use App\Entity\SessaoRemota;
use App\Repository\RelatorioDeSessaoRepository;

final class CriarRelatorioService
{
    public function __construct(
        private readonly RelatorioDeSessaoRepository $relatorios,
        private readonly GerarResumoDoRelatorioService $resumo,
    ) {
    }

    public function executar(SessaoRemota $sessao): RelatorioDeSessao
    {
        $relatorio = $this->relatorios->buscarPorSessao($sessao) ?? new RelatorioDeSessao(
            $sessao,
            $sessao->titulo() ?? 'Relatório sem título',
        );
        $relatorio->definirNota($sessao->titulo());
        $gerado = $this->resumo->executar($sessao);
        $relatorio->atualizarResumo($gerado['resumo'], $gerado['eventoEmFoco']);
        $this->relatorios->salvar($relatorio);
        $this->relatorios->flush();

        return $relatorio;
    }
}
