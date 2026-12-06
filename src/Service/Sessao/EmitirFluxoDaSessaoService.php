<?php

declare(strict_types=1);

namespace App\Service\Sessao;

use App\Entity\SessaoRemota;
use App\Repository\EventoDeSessaoRepository;
use App\Serializer\Sessao\EventoDeSessaoSerializer;

final class EmitirFluxoDaSessaoService
{
    public function __construct(
        private readonly EventoDeSessaoRepository $eventos,
        private readonly EventoDeSessaoSerializer $serializer,
    ) {
    }

    public function emitir(SessaoRemota $sessao, int $depois): void
    {
        set_time_limit(70);
        $desde = $depois;
        $ciclos = 0;
        while ($ciclos < 55 && 0 === connection_aborted()) {
            $this->enviarNovos($sessao, $desde);
            if (0 === $ciclos % 15) {
                echo "event: batimento\ndata: {}\n\n";
            }
            $this->descarregar();
            ++$ciclos;
            sleep(1);
        }
    }

    private function enviarNovos(SessaoRemota $sessao, int &$desde): void
    {
        $lote = array_slice($this->eventos->listarJanela($sessao, $desde, 50, []), 0, 50);
        foreach ($lote as $evento) {
            $json = json_encode($this->serializer->serializar($evento), JSON_UNESCAPED_UNICODE);
            echo 'id: ' . $evento->sequencia() . "\n";
            echo 'data: ' . ($json === false ? '{}' : $json) . "\n\n";
            $desde = $evento->sequencia();
        }
    }

    private function descarregar(): void
    {
        while (ob_get_level() > 0) {
            ob_flush();
        }
        flush();
    }
}
