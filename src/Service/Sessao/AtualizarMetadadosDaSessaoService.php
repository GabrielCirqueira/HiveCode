<?php

declare(strict_types=1);

namespace App\Service\Sessao;

use App\DataObject\Sessao\AtualizarMetadadosDaSessaoDTO;
use App\Entity\Dispositivo;
use App\Entity\SessaoRemota;
use App\Enum\EstadoDaSessaoRemota;
use App\Enum\OrigemDaSessao;
use App\Exception\Sessao\SessaoException;
use App\Repository\SessaoRemotaRepository;
use DateTimeImmutable;

final class AtualizarMetadadosDaSessaoService
{
    public function __construct(
        private readonly SessaoRemotaRepository $sessoes,
    ) {
    }

    public function executar(
        Dispositivo $dispositivo,
        string $idLocal,
        AtualizarMetadadosDaSessaoDTO $dto,
    ): SessaoRemota {
        if (1 !== preg_match('/^[A-Za-z0-9_-]{1,80}$/', $idLocal)) {
            throw SessaoException::idLocalInvalido();
        }
        $sessao = $this->sessoes->buscarPorDispositivoEIdLocal($dispositivo, $idLocal);
        if (null === $sessao) {
            $sessao = new SessaoRemota($dispositivo, $idLocal, OrigemDaSessao::SINCRONIZADA);
            $this->sessoes->salvar($sessao);
        }
        $sessao->atualizarMetadados(
            $dto->titulo(),
            $dto->projeto(),
            $this->lerEncerramento($dto->encerradaEm()),
            $this->lerEstado($dto->estado()),
        );
        $this->aplicarOrigem($sessao, $dto->origem());
        $this->sessoes->flush();

        return $sessao;
    }

    private function lerEncerramento(?string $valor): ?DateTimeImmutable
    {
        if (null === $valor || '' === trim($valor)) {
            return null;
        }
        try {
            return new DateTimeImmutable($valor);
        } catch (\Exception) {
            throw SessaoException::registroInvalido(0);
        }
    }

    private function aplicarOrigem(SessaoRemota $sessao, ?string $origem): void
    {
        if ('relatorio' !== $origem) {
            return;
        }
        $sessao->definirOrigem(OrigemDaSessao::RELATORIO);
        $sessao->atualizarMetadados(null, null, null, EstadoDaSessaoRemota::RELATADA);
    }

    private function lerEstado(?string $valor): ?EstadoDaSessaoRemota
    {
        if (null === $valor || '' === trim($valor)) {
            return null;
        }

        return EstadoDaSessaoRemota::from($valor);
    }
}
