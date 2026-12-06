<?php

declare(strict_types=1);

namespace App\Service\Cofre;

use App\Infra\Cofre\CifradorDeChaves;
use App\Repository\ChaveDeProvedorRepository;

final class RotacionarChaveMestraService
{
    public function __construct(
        private readonly ChaveDeProvedorRepository $chaveRepository,
        private readonly CifradorDeChaves $cifrador,
    ) {
    }

    public function executar(string $chaveAntigaBase64, string $chaveNovaBase64): int
    {
        $registros = $this->chaveRepository->listarTodasAtivas();
        $recifradas = 0;

        foreach ($registros as $registro) {
            $emClaro = $this->cifrador->decifrar(
                $registro->textoCifrado(),
                $registro->nonce(),
                $chaveAntigaBase64,
            );
            $novoPacote = $this->cifrador->cifrar($emClaro, $chaveNovaBase64);
            sodium_memzero($emClaro);

            $registro->recifrar(
                $novoPacote['textoCifrado'],
                $novoPacote['nonce'],
                $novoPacote['idDaChaveMestra'],
            );
            $this->chaveRepository->salvar($registro, false);
            ++$recifradas;
        }

        $this->chaveRepository->flush();

        return $recifradas;
    }
}
