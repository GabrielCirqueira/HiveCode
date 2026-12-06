<?php

declare(strict_types=1);

namespace App\Service\Cofre;

use App\DataObject\Cofre\ResultadoVerificacaoChaveDTO;
use App\Entity\ChaveDeProvedor;
use App\Entity\Usuario;
use App\Exception\Cofre\CofreException;
use App\Infra\Cofre\CifradorDeChaves;
use App\Infra\Provedores\VerificadorDeChave;
use App\Repository\ChaveDeProvedorRepository;

final class VerificarChaveService
{
    public function __construct(
        private readonly ChaveDeProvedorRepository $chaveRepository,
        private readonly CifradorDeChaves $cifrador,
        private readonly VerificadorDeChave $verificadorDeChave,
    ) {
    }

    public function executar(Usuario $usuario, string $uuid): ResultadoVerificacaoChaveDTO
    {
        $registro = $this->chaveRepository->buscarAtivaPorUuidEUsuario($uuid, $usuario);
        if (null === $registro) {
            throw CofreException::chaveNaoEncontrada();
        }

        return $this->executarComRegistro($registro);
    }

    public function executarComRegistro(ChaveDeProvedor $registro): ResultadoVerificacaoChaveDTO
    {
        $chaveEmClaro = $this->cifrador->decifrar($registro->textoCifrado(), $registro->nonce());
        $resultado = $this->verificadorDeChave->verificar($registro->provedor(), $chaveEmClaro);
        sodium_memzero($chaveEmClaro);

        $registro->registrarVerificacao(
            $resultado->estado(),
            $resultado->mensagem(),
            $resultado->verificadaEm(),
        );
        $this->chaveRepository->salvar($registro);

        return $resultado;
    }
}
