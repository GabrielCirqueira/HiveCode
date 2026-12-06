<?php

declare(strict_types=1);

namespace App\Service\Sessao;

use App\Exception\Sessao\SessaoException;
use Psr\Cache\CacheItemPoolInterface;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

final class LimiteDeConexoesDoFluxo
{
    private const int MAXIMO = 3;

    public function __construct(
        #[Autowire(service: 'cache.app')]
        private readonly CacheItemPoolInterface $cache,
    ) {
    }

    public function reservar(string $usuarioUuid): void
    {
        $item = $this->cache->getItem('fluxo_' . $usuarioUuid);
        $atual = is_int($item->get()) ? $item->get() : 0;
        if ($atual >= self::MAXIMO) {
            throw SessaoException::fluxoLotado();
        }
        $item->set($atual + 1);
        $item->expiresAfter(90);
        $this->cache->save($item);
    }

    public function liberar(string $usuarioUuid): void
    {
        $item = $this->cache->getItem('fluxo_' . $usuarioUuid);
        $atual = is_int($item->get()) ? $item->get() : 0;
        $item->set(max(0, $atual - 1));
        $item->expiresAfter(90);
        $this->cache->save($item);
    }
}
