<?php

declare(strict_types=1);

namespace App\Feature\Conta;

use App\DataObject\Conta\CadastrarContaDTO;
use App\DataObject\Conta\EntrarDTO;
use App\DataObject\Conta\ResultadoAutenticacaoDTO;
use App\Service\Conta\AutenticarUsuarioService;
use App\Service\Conta\CadastrarContaService;
use App\Service\Conta\EncerrarSessaoService;
use App\Service\Conta\RenovarSessaoService;

final class ContaFeature
{
    public function __construct(
        private readonly CadastrarContaService $cadastrarContaService,
        private readonly AutenticarUsuarioService $autenticarUsuarioService,
        private readonly RenovarSessaoService $renovarSessaoService,
        private readonly EncerrarSessaoService $encerrarSessaoService,
    ) {
    }

    public function cadastrar(CadastrarContaDTO $dto): ResultadoAutenticacaoDTO
    {
        return $this->cadastrarContaService->executar($dto);
    }

    public function entrar(EntrarDTO $dto): ResultadoAutenticacaoDTO
    {
        return $this->autenticarUsuarioService->executar($dto);
    }

    public function renovar(?string $refreshEmClaro): ResultadoAutenticacaoDTO
    {
        return $this->renovarSessaoService->executar($refreshEmClaro);
    }

    public function sair(?string $refreshEmClaro): void
    {
        $this->encerrarSessaoService->executar($refreshEmClaro);
    }
}
