<?php

declare(strict_types=1);

namespace App\Service\Cofre;

use App\DataObject\Cofre\ChaveReveladaDTO;
use App\Entity\Usuario;
use App\Infra\Cofre\CifradorDeChaves;
use App\Repository\ChaveDeProvedorRepository;

final class RevelarChavesParaDispositivoService
{
    public function __construct(
        private readonly ChaveDeProvedorRepository $chaveRepository,
        private readonly CifradorDeChaves $cifrador,
    ) {
    }

    /**
     * @return list<ChaveReveladaDTO>
     */
    public function executar(Usuario $usuario): array
    {
        $chaves = $this->chaveRepository->listarAtivasPorUsuario($usuario);
        $reveladas = [];

        foreach ($chaves as $registro) {
            $emClaro = $this->cifrador->decifrar($registro->textoCifrado(), $registro->nonce());
            $reveladas[] = new ChaveReveladaDTO($registro->provedor(), $emClaro, $registro->estado());
        }

        return $reveladas;
    }
}
