<?php

declare(strict_types=1);

namespace App\Serializer\Catalogo;

use App\Entity\ModeloDoCatalogo;
use App\Entity\ProvedorDoCatalogo;

final class ProvedorDoCatalogoSerializer
{
    /**
     * @return array<string, mixed>
     */
    public function serializar(ProvedorDoCatalogo $provedor): array
    {
        $modelos = [];
        foreach ($provedor->modelos() as $modelo) {
            $modelos[] = $this->serializarModelo($modelo);
        }

        return [
            'slug' => $provedor->slug(),
            'nome' => $provedor->nome(),
            'urlCadastro' => $provedor->urlCadastro(),
            'urlChaves' => $provedor->urlChaves(),
            'urlDocumentacao' => $provedor->urlDocumentacao(),
            'urlBaseApi' => $provedor->urlBaseApi(),
            'formato' => $provedor->formato()->value,
            'plano' => $provedor->plano()->value,
            'limitesResumo' => $provedor->limitesResumo(),
            'resetDeCota' => $provedor->resetDeCota(),
            'privacidade' => $provedor->privacidade()->value,
            'exigeCartao' => $provedor->isExigeCartao(),
            'exigeTelefone' => $provedor->isExigeTelefone(),
            'qualidadeParaCodigo' => $provedor->qualidadeParaCodigo(),
            'padraoDaChave' => $provedor->padraoDaChave(),
            'notas' => $provedor->notas(),
            'passoAPasso' => $provedor->passoAPasso(),
            'verificadoEm' => $provedor->verificadoEm()->format('Y-m-d'),
            'ativo' => $provedor->isAtivo(),
            'modelos' => $modelos,
        ];
    }

    /**
     * @param list<ProvedorDoCatalogo> $provedores
     *
     * @return list<array<string, mixed>>
     */
    public function serializarLista(array $provedores): array
    {
        return array_map(fn (ProvedorDoCatalogo $p): array => $this->serializar($p), $provedores);
    }

    /**
     * @return array<string, mixed>
     */
    private function serializarModelo(ModeloDoCatalogo $modelo): array
    {
        return [
            'idDoModelo' => $modelo->idDoModelo(),
            'nome' => $modelo->nome(),
            'contexto' => $modelo->contexto(),
            'suportaFerramentas' => $modelo->isSuportaFerramentas(),
            'gratis' => $modelo->isGratis(),
            'precoEntradaPorMilhao' => $modelo->precoEntradaPorMilhao(),
            'precoSaidaPorMilhao' => $modelo->precoSaidaPorMilhao(),
            'notaDeCodigo' => $modelo->notaDeCodigo(),
            'fonteDaNota' => $modelo->fonteDaNota(),
        ];
    }
}
