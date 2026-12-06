import { describe, expect, it } from 'bun:test'
import { formatarResumoDaRedacao, redigirRegistro } from '@/dominio/seguranca/redigirRegistro'
import { criarRegistroDeSessao } from '@/dominio/sessao/RegistroDeSessao'

const contexto = { sequencia: 1, instante: '2026-12-06T18:00:00.000Z' }

describe('redigirRegistro', () => {
  it('esconde_chaves_jwt_bearer_url_pem_e_variavel_sensivel', () => {
    const registro = criarRegistroDeSessao(contexto, 'mensagem_do_usuario', {
      texto: [
        'gsk_abcdefghijklmnopqrstuvwxyz',
        'sk-or-v1-abcdefabcdefabcdefabcdef',
        'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.assinaturaassinatura',
        'Authorization: Bearer abc.def.ghi',
        'https://ana:segredo@example.com/x',
        '-----BEGIN PRIVATE KEY-----\nCHAVE\n-----END PRIVATE KEY-----',
      ].join('\n'),
    })
    const resultado = redigirRegistro(registro)
    const texto =
      resultado.registro.tipo === 'mensagem_do_usuario' ? resultado.registro.dados.texto : ''
    expect(texto).not.toContain('gsk_abcdefghijklmnopqrstuvwxyz')
    expect(texto).not.toContain('sk-or-v1-abcdef')
    expect(texto).not.toContain('eyJhbGci')
    expect(texto).not.toContain('abc.def.ghi')
    expect(texto).not.toContain('ana:segredo')
    expect(texto).not.toContain('CHAVE')
    expect(texto).toContain('[REDIGIDO:chave]')
    expect(resultado.segredosOcultados).toBeGreaterThan(0)
    expect(formatarResumoDaRedacao(resultado)).toContain('Segredos ocultados:')
  })

  it('troca_conteudo_de_env_por_arquivo_excluido_e_mantem_o_caminho', () => {
    const registro = criarRegistroDeSessao(contexto, 'arquivo_lido', {
      caminho: '.env',
      tamanho: 20,
      conteudo: 'GROQ_API_KEY=gsk_abcdefghijklmnopqrstuvwxyz',
    })
    const resultado = redigirRegistro(registro)
    expect(resultado.arquivosExcluidos).toBe(1)
    expect(resultado.registro.tipo === 'arquivo_lido' && resultado.registro.dados.caminho).toBe(
      '.env',
    )
    expect(resultado.registro.tipo === 'arquivo_lido' && resultado.registro.dados.conteudo).toBe(
      '[ARQUIVO EXCLUÍDO]',
    )
    expect(formatarResumoDaRedacao(resultado)).toContain('Arquivos excluídos: 1')
  })
})
