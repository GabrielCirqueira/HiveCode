<?php

declare(strict_types=1);

namespace App\Service\Uso;

use App\Entity\Usuario;
use App\Repository\EventoDeSessaoRepository;
use DateTimeImmutable;

final class MontarUsoService
{
    private const int VOLUME_MINIMO = 20;

    public function __construct(
        private readonly EventoDeSessaoRepository $eventos,
    ) {
    }

    /**
     * @return array{periodo: string, provedores: list<array<string, mixed>>, recomendacoes: list<string>}
     */
    public function executar(Usuario $usuario, string $periodo): array
    {
        $desde = $this->desde($periodo);
        $mapa = [];
        foreach ($this->eventos->resumirPorProvedor($usuario, $desde) as $linha) {
            $nome = $this->nome($linha['provedor'] ?? null);
            $mapa[$nome] = $this->linha($nome, (int) $linha['pedidos'], (int) $linha['tokens']);
        }
        foreach ($this->eventos->contarTrocasEFalhas($usuario, $desde) as $linha) {
            $nome = $this->nome($linha['para'] ?? null);
            $mapa[$nome] ??= $this->linha($nome, 0, 0);
            $this->absorver($mapa[$nome], $linha);
        }
        $provedores = array_values($mapa);

        return [
            'periodo' => $periodo,
            'provedores' => $provedores,
            'recomendacoes' => $this->recomendar($provedores),
        ];
    }

    private function desde(string $periodo): DateTimeImmutable
    {
        $horas = match ($periodo) {
            '24h' => 24,
            '30d' => 24 * 30,
            default => 24 * 7,
        };

        return (new DateTimeImmutable())->modify(sprintf('-%d hours', $horas));
    }

    private function nome(mixed $valor): string
    {
        return is_string($valor) && '' !== $valor ? $valor : 'desconhecido';
    }

    /**
     * @return array<string, mixed>
     */
    private function linha(string $nome, int $pedidos, int $tokens): array
    {
        return [
            'provedor' => $nome,
            'pedidos' => $pedidos,
            'falhas' => ['429' => 0, '400' => 0, '404' => 0, 'timeout' => 0],
            'trocas' => 0,
            'mediaMs' => null,
            'tokens' => $tokens,
            'ultimoErro' => null,
        ];
    }

    /**
     * @param array<string, mixed> $alvo
     * @param array<string, mixed> $linha
     */
    private function absorver(array &$alvo, array $linha): void
    {
        $total = (int) $linha['total'];
        if ('provedor_trocado' === $linha['tipo']) {
            $alvo['trocas'] = (int) $alvo['trocas'] + $total;
        }
        $texto = strtolower((string) ($linha['motivo'] ?? '') . ' ' . (string) ($linha['mensagem'] ?? ''));
        $falhas = $alvo['falhas'];
        if (is_array($falhas)) {
            foreach (['429', '400', '404'] as $codigo) {
                if (str_contains($texto, $codigo)) {
                    $falhas[$codigo] = (int) $falhas[$codigo] + $total;
                    $alvo['ultimoErro'] = $codigo;
                }
            }
            if (str_contains($texto, 'timeout') || str_contains($texto, 'tempo')) {
                $falhas['timeout'] = (int) $falhas['timeout'] + $total;
                $alvo['ultimoErro'] = 'timeout';
            }
            $alvo['falhas'] = $falhas;
        }
    }

    /**
     * @param list<array<string, mixed>> $provedores
     *
     * @return list<string>
     */
    private function recomendar(array $provedores): array
    {
        $frases = [];
        foreach ($provedores as $item) {
            $pedidos = (int) $item['pedidos'];
            $falhas = is_array($item['falhas']) ? $item['falhas'] : [];
            $limite = (int) ($falhas['429'] ?? 0);
            $outras = (int) ($falhas['400'] ?? 0) + (int) ($falhas['404'] ?? 0);
            $tempo = (int) ($falhas['timeout'] ?? 0);
            $total = $limite + $outras + $tempo;
            if ($pedidos < self::VOLUME_MINIMO || $total < 1 || $limite * 2 < $total) {
                continue;
            }
            $percentual = (int) round(($limite / $total) * 100);
            $frases[] = sprintf(
                '%d%% das falhas de %s são limite. Considere colocá-lo mais atrás no pool.',
                $percentual,
                (string) $item['provedor'],
            );
        }

        return $frases;
    }
}
