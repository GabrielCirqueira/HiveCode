<?php

declare(strict_types=1);

namespace App\Service\Sessao;

use App\Entity\EventoDeSessao;
use App\Entity\SessaoRemota;
use App\Repository\EventoDeSessaoRepository;

final class ListarEventosDaSessaoService
{
    public function __construct(
        private readonly EventoDeSessaoRepository $eventos,
    ) {
    }

    /**
     * @param list<string> $tipos
     *
     * @return array{itens: list<EventoDeSessao>, proximaSequencia: ?int}
     */
    public function executar(SessaoRemota $sessao, int $depois, int $limite, array $tipos): array
    {
        $teto = max(1, min(200, $limite));
        $lista = $this->eventos->listarJanela($sessao, $depois, $teto, $tipos);
        $temMais = count($lista) > $teto;
        $pagina = array_slice($lista, 0, $teto);
        $ultimo = $pagina[array_key_last($pagina)] ?? null;

        return [
            'itens' => array_values($pagina),
            'proximaSequencia' => $temMais && null !== $ultimo ? $ultimo->sequencia() : null,
        ];
    }
}
