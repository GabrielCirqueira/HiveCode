<?php

declare(strict_types=1);

namespace App\Service\Conta;

use App\DataObject\Conta\CadastrarContaDTO;
use App\DataObject\Conta\ResultadoAutenticacaoDTO;
use App\Entity\Usuario;
use App\Exception\Conta\ContaException;
use App\Repository\UsuarioRepository;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;

final class CadastrarContaService
{
    public function __construct(
        private readonly UsuarioRepository $usuarioRepository,
        private readonly UserPasswordHasherInterface $passwordHasher,
        private readonly EmitirSessaoService $emitirSessaoService,
    ) {
    }

    public function executar(CadastrarContaDTO $dto): ResultadoAutenticacaoDTO
    {
        if ($this->usuarioRepository->emailJaExiste($dto->email())) {
            throw ContaException::emailJaCadastrado();
        }

        $usuario = Usuario::fromDTO($dto);
        $usuario->setPassword($this->passwordHasher->hashPassword($usuario, $dto->senha()));

        $this->usuarioRepository->salvar($usuario);

        return $this->emitirSessaoService->executar($usuario);
    }
}
