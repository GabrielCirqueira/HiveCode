module.exports = {
  forbidden: [
    {
      name: 'sem-dependencia-circular',
      severity: 'error',
      from: {},
      to: {
        circular: true,
      },
    },
    {
      name: 'dominio-nao-importa-nada-de-fora',
      severity: 'error',
      from: {
        path: '^packages/core/src/dominio/',
        pathNot: '\\.test\\.ts$',
      },
      to: {
        pathNot: '^packages/core/src/dominio/',
      },
    },
    {
      name: 'portas-so-importam-dominio',
      severity: 'error',
      from: {
        path: '^packages/core/src/portas/',
        pathNot: '\\.test\\.ts$',
      },
      to: {
        pathNot: ['^packages/core/src/portas/', '^packages/core/src/dominio/', 'node_modules/zod'],
      },
    },
    {
      name: 'aplicacao-nao-importa-infra',
      severity: 'error',
      from: {
        path: '^packages/core/src/aplicacao/',
        pathNot: '\\.test\\.ts$',
      },
      to: {
        path: '^packages/core/src/infra/',
      },
    },
    {
      name: 'infra-nao-importa-aplicacao',
      severity: 'error',
      from: {
        path: '^packages/core/src/infra/',
        pathNot: '\\.test\\.ts$',
      },
      to: {
        path: '^packages/core/src/aplicacao/',
      },
    },
    {
      name: 'nucleo-nao-conhece-interface-nem-executavel',
      severity: 'error',
      from: {
        path: '^packages/core/',
      },
      to: {
        path: '^packages/(tui|executavel)/',
      },
    },
    {
      name: 'tui-so-usa-api-publica-do-nucleo',
      severity: 'error',
      from: {
        path: '^packages/tui/',
      },
      to: {
        path: '^packages/core/src/(?!index\\.ts$)',
      },
    },
    {
      name: 'codigo-de-producao-nao-importa-teste',
      severity: 'error',
      from: {
        path: '^packages/',
        pathNot: ['\\.test\\.tsx?$', '^packages/core/src/suporte-de-testes/'],
      },
      to: {
        path: ['^packages/core/src/suporte-de-testes/', '\\.test\\.tsx?$'],
      },
    },
  ],
  options: {
    doNotFollow: {
      path: 'node_modules',
    },
    tsPreCompilationDeps: true,
    tsConfig: {
      fileName: 'tsconfig.json',
    },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['types', 'import', 'default'],
      mainFields: ['types', 'typings', 'module', 'main'],
    },
  },
}
