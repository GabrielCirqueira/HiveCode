import { describe, expect, it } from 'bun:test'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ocultarSegredos } from '@/dominio/seguranca/ocultarSegredos'
import { analisarArquivoEnv } from '@/infra/configuracao/ambiente/analisarArquivoEnv'
import { LeitorDeChavesDeAmbiente } from '@/infra/configuracao/ambiente/LeitorDeChavesDeAmbiente'
import { ResolvedorDeChavesFalso } from '@/suporte-de-testes/provedores/ResolvedorDeChavesFalso'

describe('analisarArquivoEnv e LeitorDeChavesDeAmbiente', () => {
  it('interpreta_linhas_env_com_aspas_export_e_comentarios', () => {
    const conteudo = [
      '# comentário inicial',
      '',
      'GROQ_API_KEY=gsk_valor_simples # comentário inline',
      'export CEREBRAS_API_KEY="chave-com-espaco e \\"aspas\\""',
      "OPENROUTER_API_KEY='chave-literal-#nao-eh-comentario'",
      'LINHA_INVALIDA_SEM_IGUAL',
      'VAZIA=',
    ].join('\r\n')

    const resultado = analisarArquivoEnv(conteudo)

    expect(resultado).toEqual({
      GROQ_API_KEY: 'gsk_valor_simples',
      CEREBRAS_API_KEY: 'chave-com-espaco e "aspas"',
      OPENROUTER_API_KEY: 'chave-literal-#nao-eh-comentario',
      VAZIA: '',
    })
  })

  it('aplica_precedencia_entre_processo_env_do_projeto_e_env_global', () => {
    const baseTemporaria = mkdtempSync(join(tmpdir(), 'hivecode-env-'))
    try {
      const home = join(baseTemporaria, 'home')
      const projeto = join(baseTemporaria, 'projeto')
      mkdirSync(join(home, '.config', 'hivecode'), { recursive: true })
      mkdirSync(projeto, { recursive: true })

      writeFileSync(
        join(home, '.config', 'hivecode', '.env'),
        'CHAVE_GLOBAL=global-1111\nCHAVE_COMUM=do-global-2222\nCHAVE_PROC=do-global-3333\n',
        'utf8',
      )
      writeFileSync(
        join(projeto, '.env'),
        'CHAVE_COMUM=do-projeto-4444\nCHAVE_PROC=do-projeto-5555\nCHAVE_VAZIA=   \n',
        'utf8',
      )

      const leitor = LeitorDeChavesDeAmbiente.carregar({
        diretorioDoProjeto: projeto,
        diretorioHome: home,
        ambienteDoProcesso: { CHAVE_PROC: 'do-processo-6666' },
      })

      expect(leitor.obterChave('CHAVE_GLOBAL')).toBe('global-1111')
      expect(leitor.obterChave('CHAVE_COMUM')).toBe('do-projeto-4444')
      expect(leitor.obterChave('CHAVE_PROC')).toBe('do-processo-6666')
      expect(leitor.obterChave('CHAVE_VAZIA')).toBeUndefined()
      expect(leitor.obterChave('INEXISTENTE')).toBeUndefined()

      const segredos = leitor.listarSegredosConhecidos()
      expect(segredos).toContain('global-1111')
      expect(segredos).toContain('do-projeto-4444')
      expect(segredos).toContain('do-processo-6666')
      expect(ocultarSegredos('log com do-projeto-4444 e do-processo-6666', segredos)).toBe(
        'log com [REDIGIDO] e [REDIGIDO]',
      )
    } finally {
      rmSync(baseTemporaria, { recursive: true, force: true })
    }
  })

  it('funciona_sem_arquivos_env_existentes', () => {
    const baseTemporaria = mkdtempSync(join(tmpdir(), 'hivecode-sem-env-'))
    try {
      const leitor = LeitorDeChavesDeAmbiente.carregar({
        diretorioDoProjeto: baseTemporaria,
        diretorioHome: baseTemporaria,
        ambienteDoProcesso: {},
      })

      expect(leitor.obterChave('GROQ_API_KEY')).toBeUndefined()
      expect(leitor.listarSegredosConhecidos()).toEqual([])
    } finally {
      rmSync(baseTemporaria, { recursive: true, force: true })
    }
  })

  it('permite_controlar_chaves_no_resolvedor_falso', () => {
    const falso = new ResolvedorDeChavesFalso({ GROQ_API_KEY: 'chave-teste-1234' })

    expect(falso.obterChave('GROQ_API_KEY')).toBe('chave-teste-1234')
    expect(falso.listarSegredosConhecidos()).toEqual(['chave-teste-1234'])

    falso.definir('GROQ_API_KEY', '   ')
    expect(falso.obterChave('GROQ_API_KEY')).toBeUndefined()
  })
})
