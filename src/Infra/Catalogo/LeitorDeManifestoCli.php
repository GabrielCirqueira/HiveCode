<?php

declare(strict_types=1);

namespace App\Infra\Catalogo;

use App\Exception\Catalogo\CatalogoException;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

final class LeitorDeManifestoCli
{
    private const string CAMINHO_RELATIVO_MANIFESTO = '/documentation/release/manifesto.json';

    public function __construct(
        #[Autowire('%kernel.project_dir%')]
        private readonly string $diretorioDoProjeto,
    ) {
    }

    /**
     * @return array<string, mixed>
     */
    public function lerManifesto(): array
    {
        $caminho = $this->diretorioDoProjeto.self::CAMINHO_RELATIVO_MANIFESTO;
        if (!is_file($caminho) || !is_readable($caminho)) {
            throw CatalogoException::arquivoDeCatalogoInvalido('manifesto de versão do CLI ausente.');
        }

        $conteudo = file_get_contents($caminho);
        if (false === $conteudo) {
            throw CatalogoException::arquivoDeCatalogoInvalido('falha ao ler o manifesto de versão do CLI.');
        }

        try {
            $dados = json_decode($conteudo, true, 512, JSON_THROW_ON_ERROR);
        } catch (\JsonException) {
            throw CatalogoException::arquivoDeCatalogoInvalido('manifesto do CLI em formato JSON inválido.');
        }

        if (!is_array($dados) || !isset($dados['versao'])) {
            throw CatalogoException::arquivoDeCatalogoInvalido('campo versao ausente no manifesto do CLI.');
        }

        /* @var array<string, mixed> $dados */
        return $dados;
    }
}
