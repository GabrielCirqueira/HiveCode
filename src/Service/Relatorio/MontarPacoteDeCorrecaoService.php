<?php

declare(strict_types=1);

namespace App\Service\Relatorio;

use App\Entity\EventoDeSessao;
use App\Entity\RelatorioDeSessao;
use App\Repository\AnotacaoDeRelatorioRepository;
use App\Repository\EventoDeSessaoRepository;

final class MontarPacoteDeCorrecaoService
{
    public function __construct(
        private readonly EventoDeSessaoRepository $eventos,
        private readonly AnotacaoDeRelatorioRepository $anotacoes,
        private readonly IntegracaoDeIssue $issues,
    ) {
    }

    /**
     * @param list<int> $sequencias
     *
     * @return array{markdown: string, json: array<string, mixed>}
     */
    public function executar(RelatorioDeSessao $relatorio, array $sequencias): array
    {
        $escolhidos = $this->escolher($relatorio, $sequencias);
        $json = [
            'titulo' => $relatorio->titulo(),
            'sintoma' => $relatorio->nota(),
            'erro' => $relatorio->resumo()['primeiroErro'] ?? null,
            'causa' => $relatorio->causa()?->value,
            'eventos' => array_map($this->evento(...), $escolhidos),
            'anotacoes' => array_map(
                static fn ($item): string => $item->texto(),
                $this->anotacoes->listar($relatorio),
            ),
            'arquivos' => $this->arquivos($escolhidos),
            'corrigidoNaVersao' => $relatorio->resumo()['corrigidoNaVersao'] ?? null,
            'issue' => $this->issues->referencia($relatorio),
        ];

        return ['markdown' => $this->markdown($json), 'json' => $json];
    }

    /**
     * @param list<int> $sequencias
     *
     * @return list<EventoDeSessao>
     */
    private function escolher(RelatorioDeSessao $relatorio, array $sequencias): array
    {
        $foco = $relatorio->eventoEmFoco() ?? -1;
        $janela = $this->eventos->listarJanela($relatorio->sessao(), max(-1, $foco - 6), 20, []);
        $pagina = array_slice($janela, 0, 20);
        if ([] === $sequencias) {
            return $pagina;
        }

        return array_values(array_filter(
            $pagina,
            static fn (EventoDeSessao $evento): bool => in_array($evento->sequencia(), $sequencias, true),
        ));
    }

    /**
     * @return array<string, mixed>
     */
    private function evento(EventoDeSessao $evento): array
    {
        return [
            'sequencia' => $evento->sequencia(),
            'tipo' => $evento->tipo(),
            'dados' => $evento->dados(),
        ];
    }

    /**
     * @param list<EventoDeSessao> $eventos
     *
     * @return list<string>
     */
    private function arquivos(array $eventos): array
    {
        $caminhos = [];
        foreach ($eventos as $evento) {
            $caminho = $evento->dados()['caminho'] ?? null;
            if (is_string($caminho) && '' !== $caminho) {
                $caminhos[] = $caminho;
            }
        }

        return array_values(array_unique($caminhos));
    }

    /**
     * @param array<string, mixed> $json
     */
    private function markdown(array $json): string
    {
        $erro = is_array($json['erro']) ? (string) ($json['erro']['mensagem'] ?? '') : '';
        $arquivos = implode("\n", array_map(static fn (string $item): string => "- {$item}", $json['arquivos']));
        $anotacoes = implode("\n", array_map(static fn (string $item): string => "- {$item}", $json['anotacoes']));
        $trecho = json_encode($json['eventos'], JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);

        return implode("\n\n", [
            '# ' . $json['titulo'],
            '## Sintoma',
            (string) ($json['sintoma'] ?? 'Sem nota.'),
            '## Erro',
            '' === $erro ? 'Sem erro registrado.' : $erro,
            '## Eventos',
            false === $trecho ? '' : $trecho,
            '## Hipótese',
            '' === $anotacoes ? 'Sem anotações.' : $anotacoes,
            '## Arquivos',
            '' === $arquivos ? 'Nenhum arquivo no trecho.' : $arquivos,
            '## Critério de aceite',
            'O erro deixa de ocorrer e os arquivos citados continuam consistentes.',
        ]);
    }
}
