import { describe, expect, it } from 'bun:test'
import { criarEstadoDaEntrada } from '@tui/entrada/EstadoDaEntrada'
import { prepararEnvioDaEntrada } from '@tui/entrada/prepararEnvioDaEntrada'
import { reduzirEntrada } from '@tui/entrada/reduzirEntrada'
import { sugerirComandos } from '@tui/entrada/sugestoesDaEntrada'

describe('reduzirEntrada', () => {
  it('suporta_multilinha_historico_autocomplete_e_colagem_grande', () => {
    let estado = criarEstadoDaEntrada()
    estado = reduzirEntrada(estado, { tipo: 'Inserir', texto: 'linha 1' })
    estado = reduzirEntrada(estado, { tipo: 'Inserir', texto: '\n' })
    estado = reduzirEntrada(estado, { tipo: 'Inserir', texto: 'linha 2' })
    expect(estado.texto).toBe('linha 1\nlinha 2')

    estado = reduzirEntrada(estado, { tipo: 'ConfirmarEnvio', texto: estado.texto })
    expect(estado.texto).toBe('')
    expect(estado.historico).toEqual(['linha 1\nlinha 2'])

    estado = reduzirEntrada(estado, { tipo: 'Inserir', texto: 'rascunho' })
    estado = reduzirEntrada(estado, { tipo: 'NavegarHistorico', sentido: 'anterior' })
    expect(estado.texto).toBe('linha 1\nlinha 2')
    estado = reduzirEntrada(estado, { tipo: 'NavegarHistorico', sentido: 'proximo' })
    expect(estado.texto).toBe('rascunho')

    estado = reduzirEntrada(estado, { tipo: 'Substituir', texto: '/aj' })
    estado = reduzirEntrada(estado, {
      tipo: 'DefinirSugestoes',
      sugestoes: sugerirComandos('aj', [
        { nome: 'ajuda', descricao: 'Ajuda', uso: '/ajuda' },
        { nome: 'sair', descricao: 'Sair', uso: '/sair' },
      ]),
    })
    expect(estado.sugestoes).toHaveLength(1)
    estado = reduzirEntrada(estado, { tipo: 'AceitarSugestao' })
    expect(estado.texto).toBe('/ajuda ')

    const grande = Array.from({ length: 10 }, (_, indice) => `linha ${indice}`).join('\n')
    estado = reduzirEntrada(criarEstadoDaEntrada(), { tipo: 'Colar', conteudo: grande })
    expect(estado.texto).toContain('[colado #1:')
    expect(estado.colagens).toHaveLength(1)
    const envio = prepararEnvioDaEntrada(estado)
    expect(envio?.texto).toBe(grande)
    expect(envio?.exibicao).toContain('[colado #1:')
  })
})
