<?php

declare(strict_types=1);

namespace App\Command;

use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Input\InputOption;
use Symfony\Component\Console\Output\OutputInterface;
use Symfony\Component\Console\Style\SymfonyStyle;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\Routing\Route;
use Symfony\Component\Routing\RouterInterface;
use Symfony\Component\Yaml\Yaml;

#[AsCommand(
    name: 'hivecode:api:openapi',
    description: 'Gera documentation/api/openapi.yaml a partir das rotas /api/v1/ registradas.',
)]
final class GerarOpenApiCommand extends Command
{
    public function __construct(
        private readonly RouterInterface $router,
        #[Autowire('%kernel.project_dir%')]
        private readonly string $diretorioProjeto,
        #[Autowire('%app_version_padrao%')]
        private readonly string $versaoApp,
        #[Autowire('%hivecode_api_versao%')]
        private readonly string $apiVersao,
        #[Autowire('%env(HIVECODE_URL_PUBLICA)%')]
        private readonly string $urlPublica,
    ) {
        parent::__construct();
    }

    protected function configure(): void
    {
        $this->addOption(
            'saida',
            null,
            InputOption::VALUE_REQUIRED,
            'Caminho relativo do arquivo OpenAPI YAML',
            'documentation/api/openapi.yaml',
        );
    }

    protected function execute(InputInterface $input, OutputInterface $output): int
    {
        $io = new SymfonyStyle($input, $output);
        $caminhoRelativo = (string) $input->getOption('saida');
        $caminhoCompleto = $this->diretorioProjeto.'/'.ltrim($caminhoRelativo, '/');

        $paths = $this->coletarRotasApiV1();
        $especificacao = [
            'openapi' => '3.1.0',
            'info' => [
                'title' => 'Hivecode API',
                'version' => sprintf('%s (API v%s)', $this->versaoApp, $this->apiVersao),
                'description' => 'Contrato versionado da API web e do pareamento do Hivecode CLI.',
            ],
            'servers' => [
                ['url' => rtrim($this->urlPublica, '/'), 'description' => 'URL pública'],
            ],
            'components' => $this->montarComponentes(),
            'paths' => $paths,
        ];

        $diretorio = dirname($caminhoCompleto);
        if (!is_dir($diretorio)) {
            mkdir($diretorio, 0755, true);
        }

        $yaml = Yaml::dump($especificacao, 10, 2, Yaml::DUMP_OBJECT_AS_MAP);
        file_put_contents($caminhoCompleto, $yaml);

        $io->success(sprintf(
            'OpenAPI gerado em %s com %d caminho(s) /api/v1/.',
            $caminhoRelativo,
            count($paths),
        ));

        return Command::SUCCESS;
    }

    /**
     * @return array<string, array<string, mixed>>
     */
    private function coletarRotasApiV1(): array
    {
        $rotas = [];
        foreach ($this->router->getRouteCollection()->all() as $nome => $rota) {
            $caminho = $rota->getPath();
            if (!str_starts_with($caminho, '/api/v1/')) {
                continue;
            }
            $metodos = $rota->getMethods();
            if ([] === $metodos) {
                $metodos = ['GET'];
            }
            foreach ($metodos as $metodo) {
                $rotas[$caminho][strtolower($metodo)] = $this->descreverOperacao($nome, $caminho, strtoupper($metodo), $rota);
            }
        }

        ksort($rotas);

        return $rotas;
    }

    /**
     * @return array<string, mixed>
     */
    private function descreverOperacao(string $nomeRota, string $caminho, string $metodo, Route $rota): array
    {
        $operacao = [
            'operationId' => $nomeRota,
            'tags' => [$this->inferirTag($caminho)],
            'summary' => $this->inferirResumo($nomeRota, $metodo, $caminho),
            'responses' => $this->montarRespostas($caminho, $metodo),
        ];

        $parametros = $this->extrairParametrosDeCaminho($rota);
        if (str_starts_with($caminho, '/api/v1/dispositivo/')) {
            $parametros[] = [
                'name' => 'X-Hivecode-Cli',
                'in' => 'header',
                'required' => false,
                'schema' => ['type' => 'string'],
                'description' => 'Versão SemVer do Hivecode CLI (ex.: 0.2.3). Versões abaixo da mínima recebem HTTP 426.',
            ];
        }
        if ('/api/v1/dispositivo/configuracao' === $caminho) {
            $parametros[] = [
                'name' => 'If-None-Match',
                'in' => 'header',
                'required' => false,
                'schema' => ['type' => 'string'],
                'description' => 'ETag anterior para resposta condicional 304 Not Modified.',
            ];
        }
        if ([] !== $parametros) {
            $operacao['parameters'] = $parametros;
        }

        $seguranca = $this->inferirSeguranca($caminho);
        if ([] !== $seguranca) {
            $operacao['security'] = $seguranca;
        }

        if (in_array($metodo, ['POST', 'PUT', 'PATCH'], true)) {
            $operacao['requestBody'] = [
                'required' => false,
                'content' => [
                    'application/json' => [
                        'schema' => ['type' => 'object'],
                    ],
                ],
            ];
        }

        return $operacao;
    }

    private function inferirTag(string $caminho): string
    {
        $segmentos = explode('/', trim($caminho, '/'));
        $grupo = $segmentos[2] ?? 'sistema';

        return match ($grupo) {
            'conta', 'auth' => 'Conta',
            'provedores' => 'Catálogo',
            'chaves', 'pool' => 'Cofre e Pool',
            'vinculacoes', 'dispositivos' => 'Dispositivos (Web)',
            'dispositivo' => 'Dispositivo (CLI)',
            'cli' => 'CLI',
            default => 'Sistema',
        };
    }

    private function inferirResumo(string $nomeRota, string $metodo, string $caminho): string
    {
        return match ($nomeRota) {
            'api_saude' => 'Verifica saúde do servidor, versão da API e versão mínima do CLI',
            'api_health' => 'Verifica saúde da infraestrutura (banco e disco)',
            'api_cli_versao' => 'Obtém o manifesto da versão mais recente do Hivecode CLI',
            'api_provedores_listar' => 'Lista provedores e modelos ativos do catálogo',
            'api_provedores_detalhar' => 'Detalha um provedor específico do catálogo pelo slug',
            'api_conta_cadastro' => 'Cria nova conta de usuário e emite JWT + cookie HttpOnly de refresh',
            'api_conta_entrar' => 'Autentica conta existente e emite JWT + cookie HttpOnly de refresh',
            'api_conta_renovar' => 'Renova JWT com rotação do refresh token em cookie HttpOnly',
            'api_conta_sair' => 'Revoga refresh token atual e limpa o cookie da sessão',
            'api_conta_eu' => 'Retorna dados do usuário autenticado',
            'api_conta_atividade' => 'Lista eventos recentes da trilha de auditoria de segurança da conta',
            'api_chaves_listar' => 'Lista chaves mascaradas do cofre do usuário',
            'api_chaves_guardar' => 'Cifra (libsodium secretbox) e salva ou atualiza chave de provedor',
            'api_chaves_remover' => 'Remove logicamente uma chave do cofre',
            'api_chaves_verificar' => 'Testa uma chave cifrada contra /models do provedor',
            'api_pool_obter' => 'Obtém ordem e estado dos provedores no pool do usuário',
            'api_pool_atualizar' => 'Substitui preferências de ordem, modelo e privacidade do pool',
            'api_vinculacoes_gerar' => 'Gera token efêmero HIVE-XXXX-XXXX (TTL 10 min, máx. 5 ativos)',
            'api_dispositivos_listar' => 'Lista dispositivos CLI vinculados à conta',
            'api_dispositivos_renomear' => 'Renomeia um dispositivo CLI vinculado',
            'api_dispositivos_revogar' => 'Revoga o acesso de um dispositivo CLI específico',
            'api_dispositivos_revogar_todos' => 'Revoga todos os dispositivos CLI da conta (saída global)',
            'api_dispositivo_cli_parear' => 'Consome token HIVE-XXXX-XXXX atomicamente e emite credencial hvc_*',
            'api_dispositivo_cli_eu' => 'Consulta identidade da conta e do dispositivo autenticado por hvc_*',
            'api_dispositivo_cli_sair' => 'Revoga a credencial do próprio dispositivo CLI',
            'api_dispositivo_configuracao_obter' => 'Entrega chaves e ordem do pool ao CLI com ETag e Cache-Control: no-store',
            default => sprintf('%s %s', $metodo, $caminho),
        };
    }

    /**
     * @return list<array<string, list<string>>>
     */
    private function inferirSeguranca(string $caminho): array
    {
        $publicas = [
            '/api/v1/saude',
            '/api/v1/health',
            '/api/v1/cli/versao',
            '/api/v1/provedores',
            '/api/v1/conta/cadastro',
            '/api/v1/conta/entrar',
            '/api/v1/conta/renovar',
            '/api/v1/conta/sair',
            '/api/v1/dispositivo/parear',
            '/api/v1/auth/registro',
        ];

        if (in_array($caminho, $publicas, true) || str_starts_with($caminho, '/api/v1/provedores/')) {
            return [];
        }

        if (str_starts_with($caminho, '/api/v1/dispositivo/')) {
            return [['bearerDispositivo' => []]];
        }

        return [['bearerJwt' => []]];
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function extrairParametrosDeCaminho(Route $rota): array
    {
        $parametros = [];
        foreach ($rota->compile()->getPathVariables() as $variavel) {
            $parametros[] = [
                'name' => $variavel,
                'in' => 'path',
                'required' => true,
                'schema' => ['type' => 'string'],
            ];
        }

        return $parametros;
    }

    /**
     * @return array<string, mixed>
     */
    private function montarRespostas(string $caminho, string $metodo): array
    {
        $codigoSucesso = 'DELETE' === $metodo && !str_ends_with($caminho, '/dispositivos')
            ? '204'
            : ('POST' === $metodo && in_array($caminho, ['/api/v1/conta/cadastro', '/api/v1/chaves', '/api/v1/vinculacoes', '/api/v1/dispositivo/parear'], true) ? '201' : '200');

        $respostas = [
            $codigoSucesso => [
                'description' => 'Operação concluída com sucesso.',
                'content' => '204' === $codigoSucesso ? null : [
                    'application/json' => [
                        'schema' => ['$ref' => '#/components/schemas/EnvelopeSucesso'],
                    ],
                ],
            ],
            '401' => [
                'description' => 'Não autenticado, sessão expirada ou dispositivo revogado.',
                'content' => [
                    'application/json' => [
                        'schema' => ['$ref' => '#/components/schemas/EnvelopeErro'],
                    ],
                ],
            ],
            '426' => [
                'description' => 'Versão do Hivecode CLI abaixo da mínima suportada (code: cli_desatualizado).',
                'content' => [
                    'application/json' => [
                        'schema' => ['$ref' => '#/components/schemas/EnvelopeErro'],
                    ],
                ],
            ],
        ];

        if ('204' === $codigoSucesso) {
            unset($respostas['204']['content']);
        }
        if ('/api/v1/dispositivo/configuracao' === $caminho) {
            $respostas['304'] = ['description' => 'Configuração sem alterações desde o último ETag.'];
        }

        return $respostas;
    }

    /**
     * @return array<string, mixed>
     */
    private function montarComponentes(): array
    {
        return [
            'securitySchemes' => [
                'bearerJwt' => [
                    'type' => 'http',
                    'scheme' => 'bearer',
                    'bearerFormat' => 'JWT',
                    'description' => 'JWT de curta duração (15 min) emitido para o aplicativo web.',
                ],
                'bearerDispositivo' => [
                    'type' => 'http',
                    'scheme' => 'bearer',
                    'description' => 'Credencial opaca hvc_* exclusiva do Hivecode CLI (firewall isolado).',
                ],
            ],
            'schemas' => [
                'EnvelopeSucesso' => [
                    'type' => 'object',
                    'required' => ['success', 'data'],
                    'properties' => [
                        'success' => ['type' => 'boolean', 'const' => true],
                        'data' => ['type' => ['object', 'array', 'null']],
                    ],
                ],
                'EnvelopeErro' => [
                    'type' => 'object',
                    'required' => ['success', 'error'],
                    'properties' => [
                        'success' => ['type' => 'boolean', 'const' => false],
                        'error' => ['type' => 'string'],
                        'code' => ['type' => 'string', 'description' => 'Código estável em snake_case (ver documentation/api/fluxos.md).'],
                        'details' => ['type' => 'object'],
                    ],
                ],
            ],
        ];
    }
}
