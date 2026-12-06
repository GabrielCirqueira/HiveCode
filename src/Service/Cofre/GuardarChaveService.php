<?php

declare(strict_types=1);

namespace App\Service\Cofre;

use App\DataObject\Cofre\GuardarChaveDTO;
use App\Entity\ChaveDeProvedor;
use App\Entity\Usuario;
use App\Exception\Catalogo\CatalogoException;
use App\Exception\Cofre\CofreException;
use App\Infra\Cofre\CifradorDeChaves;
use App\Repository\ChaveDeProvedorRepository;
use App\Repository\ProvedorDoCatalogoRepository;

final class GuardarChaveService
{
    private const int TAMANHO_ULTIMOS_CARACTERES = 4;

    public function __construct(
        private readonly ProvedorDoCatalogoRepository $provedorRepository,
        private readonly ChaveDeProvedorRepository $chaveRepository,
        private readonly CifradorDeChaves $cifrador,
        private readonly VerificarChaveService $verificarChaveService,
    ) {
    }

    public function executar(Usuario $usuario, GuardarChaveDTO $dto): ChaveDeProvedor
    {
        $provedor = $this->provedorRepository->buscarAtivoPorSlug($dto->provedorSlug());
        if (null === $provedor) {
            throw CatalogoException::provedorNaoEncontrado($dto->provedorSlug());
        }

        $chaveEmClaro = $dto->chave();
        $padrao = $provedor->padraoDaChave();
        if (null !== $padrao && '' !== $padrao && 1 !== @preg_match('/'.$padrao.'/', $chaveEmClaro)) {
            throw CofreException::formatoDeChaveInvalido($provedor->nome());
        }

        $cifrada = $this->cifrador->cifrar($chaveEmClaro);
        $ultimosQuatro = mb_substr($chaveEmClaro, -self::TAMANHO_ULTIMOS_CARACTERES);
        $rotulo = '' !== $dto->rotulo() ? $dto->rotulo() : $provedor->nome();

        $existente = $this->chaveRepository->buscarAtivaPorUsuarioEProvedor($usuario, $provedor);
        if (null !== $existente) {
            $registro = $existente->substituirSegredo(
                $rotulo,
                $cifrada['textoCifrado'],
                $cifrada['nonce'],
                $cifrada['idDaChaveMestra'],
                $ultimosQuatro,
            );
        } else {
            $registro = new ChaveDeProvedor(
                $usuario,
                $provedor,
                $rotulo,
                $cifrada['textoCifrado'],
                $cifrada['nonce'],
                $cifrada['idDaChaveMestra'],
                $ultimosQuatro,
            );
        }

        $this->chaveRepository->salvar($registro);

        if ($dto->isVerificarAgora()) {
            $this->verificarChaveService->executarComRegistro($registro);
        }

        return $registro;
    }
}
