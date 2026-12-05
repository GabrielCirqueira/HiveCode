import { describe, expect, it } from 'bun:test'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { ConfiguracaoInvalida } from '@/dominio/erros/ConfiguracaoInvalida'
import { validarConfiguracao } from '@/infra/configuracao/arquivo/EsquemaDaConfiguracao'
import { FonteDeConfiguracaoEmArquivo } from '@/infra/configuracao/arquivo/FonteDeConfiguracaoEmArquivo'

function criarProvedorValido(sobrescrita: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: 'groq',
    urlBase: 'https://api.groq.com/openai/v1/',
    modelo: 'llama-3.3-70b-versatile',
    variavelDaChave: 'GROQ_API_KEY',
    prioridade: 1,
    tipoDeCota: 'dia',
    privacidade: 'nao_treina',
    ...sobrescrita,
  }
}

describe('EsquemaDaConfiguracao e FonteDeConfiguracaoEmArquivo', () => {
  it('valida_configuracao_remove_barra_final_e_tolera_campos_desconhecidos', () => {
    const configuracao = validarConfiguracao({
      campoFuturo: true,
      provedores: [criarProvedorValido({ limiteDeContexto: 131072, extraDesconhecido: 'ok' })],
    })

    expect(configuracao.provedores).toEqual([
      {
        id: 'groq',
        urlBase: 'https://api.groq.com/openai/v1',
        modelo: 'llama-3.3-70b-versatile',
        variavelDaChave: 'GROQ_API_KEY',
        prioridade: 1,
        tipoDeCota: 'dia',
        privacidade: 'nao_treina',
        ligado: true,
        suportaFerramentas: true,
        limiteDeContexto: 131072,
      },
    ])
  })

  it('mantem_desligado_por_padrao_provedor_que_pode_treinar_com_dados', () => {
    const configuracao = validarConfiguracao({
      provedores: [criarProvedorValido({ id: 'google', privacidade: 'pode_treinar' })],
    })

    expect(configuracao.provedores[0]?.ligado).toBe(false)
  })

  it('permite_ligar_explicitamente_provedor_que_pode_treinar', () => {
    const configuracao = validarConfiguracao({
      provedores: [
        criarProvedorValido({ id: 'google', privacidade: 'pode_treinar', ligado: true }),
      ],
    })

    expect(configuracao.provedores[0]?.ligado).toBe(true)
  })

  it('falha_apontando_campo_quando_url_variavel_ou_prioridade_sao_invalidos', () => {
    let erroCapturado: unknown
    try {
      validarConfiguracao(
        {
          provedores: [
            criarProvedorValido({
              urlBase: 'ftp://invalido.local',
              variavelDaChave: 'minuscula',
              prioridade: 0,
            }),
          ],
        },
        'providers.json',
      )
    } catch (erro) {
      erroCapturado = erro
    }

    expect(erroCapturado).toBeInstanceOf(ConfiguracaoInvalida)
    const erro = erroCapturado as ConfiguracaoInvalida
    expect(erro.origem).toBe('providers.json')
    expect(erro.message).toContain('provedores.0.urlBase')
    expect(erro.message).toContain('provedores.0.variavelDaChave')
    expect(erro.message).toContain('provedores.0.prioridade')
  })

  it('rejeita_ids_de_provedores_duplicados', () => {
    expect(() =>
      validarConfiguracao({
        provedores: [criarProvedorValido({ id: 'groq' }), criarProvedorValido({ id: 'groq' })],
      }),
    ).toThrow(ConfiguracaoInvalida)
  })

  it('carrega_providers_json_de_exemplo_com_provedor_que_treina_desligado', async () => {
    const caminhoExemplo = resolve(import.meta.dir, '../../../../../../providers.json')
    const fonte = new FonteDeConfiguracaoEmArquivo(caminhoExemplo)

    const configuracao = await fonte.carregar()
    const provedoresQueTreinam = configuracao.provedores.filter(
      (provedor) => provedor.privacidade === 'pode_treinar',
    )

    expect(configuracao.provedores.length).toBeGreaterThanOrEqual(2)
    expect(provedoresQueTreinam.length).toBeGreaterThanOrEqual(1)
    expect(provedoresQueTreinam.every((provedor) => provedor.ligado === false)).toBe(true)
  })

  it('lanca_erro_tipado_quando_arquivo_nao_existe_ou_tem_json_invalido', async () => {
    const pastaTemporaria = mkdtempSync(join(tmpdir(), 'hivecode-config-'))
    try {
      const fonteAusente = new FonteDeConfiguracaoEmArquivo(join(pastaTemporaria, 'ausente.json'))
      await expect(fonteAusente.carregar()).rejects.toBeInstanceOf(ConfiguracaoInvalida)

      const caminhoInvalido = join(pastaTemporaria, 'quebrado.json')
      writeFileSync(caminhoInvalido, '{ "provedores": [ }', 'utf8')
      const fonteInvalida = new FonteDeConfiguracaoEmArquivo(caminhoInvalido)
      await expect(fonteInvalida.carregar()).rejects.toBeInstanceOf(ConfiguracaoInvalida)
    } finally {
      rmSync(pastaTemporaria, { recursive: true, force: true })
    }
  })
})
