<?php

declare(strict_types=1);

namespace App\Service\Conta;

use App\DataObject\Conta\EntrarDTO;
use App\DataObject\Conta\ResultadoAutenticacaoDTO;
use App\Entity\Usuario;
use App\Exception\Conta\ContaException;
use App\Repository\UsuarioRepository;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;

final class AutenticarUsuarioService
{
    private const string HASH_FICTICIO_TEMPO_CONSTANTE = '$argon2id$v=19$m=65536,t=4,p=1$YWFhYWFhYWFhYWFhYWFhYQ$hX0T2wK6T6oT2wK6T6oT2wK6T6oT2wK6T6oT2wK6T6o';

    public function __construct(
        private readonly UsuarioRepository $usuarioRepository,
        private readonly UserPasswordHasherInterface $passwordHasher,
        private readonly EmitirSessaoService $emitirSessaoService,
    ) {
    }

    public function executar(EntrarDTO $dto): ResultadoAutenticacaoDTO
    {
        $usuario = $this->usuarioRepository->buscarPorEmail($dto->email());
        if (null === $usuario) {
            $ficticio = new Usuario('Ficticio', 'ficticio@invalido.local');
            $ficticio->setPassword(self::HASH_FICTICIO_TEMPO_CONSTANTE);
            $this->passwordHasher->isPasswordValid($ficticio, $dto->senha());

            throw ContaException::credenciaisInvalidas();
        }

        if (!$this->passwordHasher->isPasswordValid($usuario, $dto->senha())) {
            throw ContaException::credenciaisInvalidas();
        }

        return $this->emitirSessaoService->executar($usuario);
    }
}
