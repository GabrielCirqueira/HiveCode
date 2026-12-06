<?php

declare(strict_types=1);

namespace App\Infra\Catalogo;

use App\Exception\Catalogo\CatalogoException;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

final class LeitorDeCatalogoLocal
{
    private const string CAMINHO_RELATIVO_CATALOGO = '/documentation/catalogo/provedores.json';

    public function __construct(
        #[Autowire('%kernel.project_dir%')]
        private readonly string $diretorioDoProjeto,
    ) {
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function lerProvedores(): array
    {
        $caminho = $this->diretorioDoProjeto.self::CAMINHO_RELATIVO_CATALOGO;
        if (!is_file($caminho) || !is_readable($caminho)) {
            throw CatalogoException::arquivoDeCatalogoInvalido('arquivo não encontrado.');
        }

        $conteudo = file_get_contents($caminho);
        if (false === $conteudo) {
            throw CatalogoException::arquivoDeCatalogoInvalido('falha na leitura do arquivo.');
        }

        try {
            $decodificado = json_decode($conteudo, true, 512, JSON_THROW_ON_ERROR);
        } catch (\JsonException) {
            throw CatalogoException::arquivoDeCatalogoInvalido('JSON malformado.');
        }

        if (!is_array($decodificado) || !isset($decodificado['provedores']) || !is_array($decodificado['provedores'])) {
            throw CatalogoException::arquivoDeCatalogoInvalido('lista "provedores" ausente.');
        }

        /** @var list<array<string, mixed>> $lista */
        $lista = array_values(array_filter($decodificado['provedores'], 'is_array'));

        return $lista;
    }
}
