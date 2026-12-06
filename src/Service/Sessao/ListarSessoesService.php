<?php

declare(strict_types=1);

namespace App\Service\Sessao;

use App\DataObject\Sessao\FiltroDeSessoes;
use App\Entity\SessaoRemota;
use App\Entity\Usuario;
use App\Repository\SessaoRemotaRepository;
use DateTimeInterface;

final class ListarSessoesService
{
    public function __construct(
        private readonly SessaoRemotaRepository $sessoes,
    ) {
    }

    /**
     * @return array{itens: list<SessaoRemota>, proximoCursor: ?string}
     */
    public function executar(Usuario $usuario, FiltroDeSessoes $filtro): array
    {
        $lista = $this->sessoes->listar($usuario, $filtro);
        $temMais = count($lista) > $filtro->limite();
        $pagina = array_slice($lista, 0, $filtro->limite());
        $ultimo = $pagina[array_key_last($pagina)] ?? null;
        $cursor = $temMais && null !== $ultimo
        ? $ultimo->iniciadaEm()->format(DateTimeInterface::ATOM) . '|' . $ultimo->uuid()
        : null;

        return [
            'itens' => array_values($pagina),
            'proximoCursor' => $cursor,
        ];
    }
}
