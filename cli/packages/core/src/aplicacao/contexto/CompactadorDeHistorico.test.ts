import { describe, expect, it } from 'bun:test'
import { CompactadorDeHistorico } from '@/aplicacao/contexto/CompactadorDeHistorico'
import { estimarTokensDoHistorico } from '@/aplicacao/contexto/estimarTokensDoHistorico'
import type { Mensagem } from '@/dominio/conversa/Mensagem'

function criarHistoricoGrande(): readonly Mensagem[] {
  return [
    { papel: 'sistema', conteudo: 'Você é o agente Hivecode.' },
    { papel: 'usuario', conteudo: 'Leia os arquivos iniciais do projeto.' },
    {
      papel: 'assistente',
      conteudo: 'Vou ler.',
      chamadasDeFerramenta: [{ id: 'c1', nome: 'lerArquivo', argumentos: { caminho: 'a.ts' } }],
    },
    { papel: 'ferramenta', chamadaId: 'c1', conteudo: 'x'.repeat(2_000) },
    { papel: 'usuario', conteudo: 'Agora verifique o segundo módulo.' },
    {
      papel: 'assistente',
      conteudo: 'Verificando.',
      chamadasDeFerramenta: [{ id: 'c2', nome: 'lerArquivo', argumentos: { caminho: 'b.ts' } }],
    },
    { papel: 'ferramenta', chamadaId: 'c2', conteudo: 'y'.repeat(2_000) },
    { papel: 'usuario', conteudo: 'Última pergunta protegida.' },
    { papel: 'assistente', conteudo: 'Última resposta protegida.' },
  ]
}

describe('CompactadorDeHistorico', () => {
  it('mantem_historico_inalterado_quando_esta_dentro_do_limite', async () => {
    const mensagens: readonly Mensagem[] = [
      { papel: 'sistema', conteudo: 'Sistema' },
      { papel: 'usuario', conteudo: 'Olá' },
      { papel: 'assistente', conteudo: 'Oi!' },
    ]
    const compactador = new CompactadorDeHistorico({ limiteDeContextoEmTokens: 1_000 })

    const resultado = await compactador.compactar(mensagens)

    expect(resultado.etapaAplicada).toBe('nenhuma')
    expect(resultado.mensagens).toEqual(mensagens)
  })

  it('etapa_1_trunca_saidas_antigas_de_ferramenta_protegendo_sistema_e_ultimas_trocas', async () => {
    const historico = criarHistoricoGrande()
    const compactador = new CompactadorDeHistorico({
      limiteDeContextoEmTokens: 500,
      proporcaoAlvo: 0.8,
      mensagensRecentesProtegidas: 2,
      limiteDeSaidaAntigaEmCaracteres: 80,
    })

    const resultado = await compactador.compactar(historico)

    expect(resultado.etapaAplicada).toBe('truncamento')
    expect(resultado.tokensEstimados).toBeLessThanOrEqual(400)
    expect(resultado.mensagens[0]).toEqual(historico[0])
    expect(resultado.mensagens.slice(-2)).toEqual(historico.slice(-2))
    expect(
      resultado.mensagens.some((m) =>
        m.conteudo.includes('[saída antiga truncada na compactação]'),
      ),
    ).toBe(true)
  })

  it('etapa_2_resume_trechos_antigos_quando_truncamento_nao_basta', async () => {
    const historico = criarHistoricoGrande()
    const compactador = new CompactadorDeHistorico({
      limiteDeContextoEmTokens: 200,
      proporcaoAlvo: 0.8,
      mensagensRecentesProtegidas: 2,
      resumidor: async (antigas) => `Resumo compacto de ${antigas.length} mensagens.`,
    })

    const resultado = await compactador.compactar(historico)

    expect(resultado.etapaAplicada).toBe('resumo')
    expect(resultado.tokensEstimados).toBeLessThanOrEqual(160)
    expect(resultado.mensagens[0]).toEqual(historico[0])
    expect(resultado.mensagens[1]?.conteudo).toBe('Resumo compacto de 6 mensagens.')
    expect(resultado.mensagens.slice(-2)).toEqual(historico.slice(-2))
  })

  it('etapa_3_descarta_historico_antigo_mantendo_sistema_e_mensagens_protegidas_intactas', async () => {
    const historico = criarHistoricoGrande()
    const compactador = new CompactadorDeHistorico({
      limiteDeContextoEmTokens: 80,
      proporcaoAlvo: 0.8,
      mensagensRecentesProtegidas: 2,
    })

    const resultado = await compactador.compactar(historico)

    expect(resultado.etapaAplicada).toBe('descarte')
    expect(resultado.mensagens).toEqual([...historico.slice(0, 1), ...historico.slice(-2)])
    expect(resultado.tokensEstimados).toBe(estimarTokensDoHistorico(resultado.mensagens))
  })

  it('nao_separa_resultado_de_ferramenta_da_chamada_do_assistente_na_fronteira_protegida', async () => {
    const historico: readonly Mensagem[] = [
      { papel: 'sistema', conteudo: 'Sistema' },
      { papel: 'usuario', conteudo: 'z'.repeat(800) },
      {
        papel: 'assistente',
        conteudo: 'chamando ferramenta',
        chamadasDeFerramenta: [{ id: 'c9', nome: 'lerArquivo', argumentos: { caminho: 'x.ts' } }],
      },
      { papel: 'ferramenta', chamadaId: 'c9', conteudo: 'resultado recente' },
    ]
    const compactador = new CompactadorDeHistorico({
      limiteDeContextoEmTokens: 120,
      proporcaoAlvo: 0.75,
      mensagensRecentesProtegidas: 1,
    })

    const resultado = await compactador.compactar(historico)

    const papeis = resultado.mensagens.map((m) => m.papel)
    expect(papeis.slice(-2)).toEqual(['assistente', 'ferramenta'])
  })
})
