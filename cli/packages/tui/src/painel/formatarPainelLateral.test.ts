import { describe, expect, it } from 'bun:test'
import {
  montarLinhasDeArquivos,
  montarLinhasDeProvedores,
  montarLinhasDeUso,
} from '@tui/painel/formatarPainelLateral'

describe('formatarPainelLateral', () => {
  it('monta_linhas_de_provedores_uso_e_arquivos', () => {
    const provedores = montarLinhasDeProvedores(
      [
        {
          provedorId: 'groq',
          modelo: 'llama',
          prioridade: 1,
          ligado: true,
          estado: { situacao: 'disponivel' },
        },
        {
          provedorId: 'cerebras',
          modelo: 'llama',
          prioridade: 2,
          ligado: true,
          estado: {
            situacao: 'em_espera',
            resetEmUtc: '2026-01-01T12:05:00.000Z',
            motivo: '429',
          },
        },
      ],
      'groq',
    )
    expect(provedores[0]).toMatchObject({ texto: 'groq · ativo', destaque: true })
    expect(provedores[1]?.texto).toContain('espera ')
    expect(provedores[1]?.texto).toContain('(429)')

    expect(
      montarLinhasDeUso([
        {
          provedorId: 'groq',
          totalDeRequisicoes: 3,
          sucesso: 2,
          limite: 1,
          chaveInvalida: 0,
          erro: 0,
          tokensDeEntrada: 10,
          tokensDeSaida: 5,
        },
      ])[0]?.texto,
    ).toContain('2 ok')

    expect(
      montarLinhasDeArquivos([
        {
          caminho: 'src/a.ts',
          patchUnificado: '',
          patchCompleto: '',
          segmentos: [],
          linhasOcultasTotais: 0,
          linhasAdicionadas: 2,
          linhasRemovidas: 1,
          criado: false,
          removido: false,
        },
      ])[0]?.texto,
    ).toContain('~ src/a.ts')
  })
})
