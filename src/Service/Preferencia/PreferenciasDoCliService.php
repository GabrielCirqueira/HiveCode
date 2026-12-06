<?php

declare(strict_types=1);

namespace App\Service\Preferencia;

use App\Entity\PreferenciaDoCli;
use App\Entity\Usuario;
use App\Exception\Preferencia\PreferenciaException;
use App\Repository\PreferenciaDoCliRepository;

final class PreferenciasDoCliService
{
    public function __construct(
        private readonly PreferenciaDoCliRepository $repositorio,
    ) {
    }

    /** @return array<string, mixed> */
    public function obter(Usuario $usuario): array
    {
        return $this->repositorio->buscarPorUsuario($usuario)?->valores() ?? [];
    }

    /**
     * @param array<string, mixed> $entrada
     *
     * @return array<string, mixed>
     */
    public function salvar(Usuario $usuario, array $entrada): array
    {
        $valores = $this->filtrar($entrada);
        $atual = $this->repositorio->buscarPorUsuario($usuario);
        if (null === $atual) {
            $atual = new PreferenciaDoCli($usuario, $valores);
        } else {
            $atual->substituir($valores);
        }
        $this->repositorio->salvar($atual);

        return $valores;
    }

    /**
     * @param array<string, mixed> $entrada
     *
     * @return array<string, mixed>
     */
    private function filtrar(array $entrada): array
    {
        $saida = [];
        $this->copiarEnum($entrada, $saida, 'verificacaoQuando', ['apos_editar', 'nunca']);
        $this->copiarEnum($entrada, $saida, 'idioma', ['pt', 'en']);
        $this->copiarEnum($entrada, $saida, 'aprovacaoDeLeitura', ['perguntar', 'sempre', 'nunca']);
        $this->copiarLimite($entrada, $saida);
        $this->copiarSincronizar($entrada, $saida);
        $this->copiarExclusoes($entrada, $saida);

        return $saida;
    }

    /**
     * @param array<string, mixed> $entrada
     * @param array<string, mixed> $saida
     * @param list<string>         $opcoes
     */
    private function copiarEnum(array $entrada, array &$saida, string $chave, array $opcoes): void
    {
        if (!array_key_exists($chave, $entrada) || null === $entrada[$chave]) {
            return;
        }
        $valor = $entrada[$chave];
        if (!is_string($valor) || !in_array($valor, $opcoes, true)) {
            throw PreferenciaException::valorInvalido($chave);
        }
        $saida[$chave] = $valor;
    }

    /** @param array<string, mixed> $entrada
     * @param array<string, mixed> $saida */
    private function copiarLimite(array $entrada, array &$saida): void
    {
        if (!array_key_exists('limiteDePassos', $entrada) || null === $entrada['limiteDePassos']) {
            return;
        }
        $valor = $entrada['limiteDePassos'];
        if (!is_int($valor) || $valor < 1 || $valor > 100) {
            throw PreferenciaException::valorInvalido('limiteDePassos');
        }
        $saida['limiteDePassos'] = $valor;
    }

    /** @param array<string, mixed> $entrada
     * @param array<string, mixed> $saida */
    private function copiarSincronizar(array $entrada, array &$saida): void
    {
        if (!array_key_exists('sincronizarSessoes', $entrada) || null === $entrada['sincronizarSessoes']) {
            return;
        }
        if (!is_bool($entrada['sincronizarSessoes'])) {
            throw PreferenciaException::valorInvalido('sincronizarSessoes');
        }
        $saida['sincronizarSessoes'] = $entrada['sincronizarSessoes'];
    }

    /** @param array<string, mixed> $entrada
     * @param array<string, mixed> $saida */
    private function copiarExclusoes(array $entrada, array &$saida): void
    {
        if (!array_key_exists('relatorioExcluir', $entrada) || null === $entrada['relatorioExcluir']) {
            return;
        }
        $lista = $entrada['relatorioExcluir'];
        if (!is_array($lista)) {
            throw PreferenciaException::valorInvalido('relatorioExcluir');
        }
        $saida['relatorioExcluir'] = $this->normalizarExclusoes($lista);
    }

    /**
     * @param array<mixed> $lista
     *
     * @return list<string>
     */
    private function normalizarExclusoes(array $lista): array
    {
        $nomes = [];
        foreach ($lista as $item) {
            if (!is_string($item) || $this->caminhoOuSegredo($item)) {
                throw PreferenciaException::valorInvalido('relatorioExcluir');
            }
            $nomes[] = $item;
        }

        return $nomes;
    }

    private function caminhoOuSegredo(string $item): bool
    {
        if (str_contains($item, '/') || str_contains($item, '\\') || str_starts_with($item, '~')) {
            return true;
        }

        return 1 === preg_match('/key|token|secret|password|chave/i', $item);
    }
}
