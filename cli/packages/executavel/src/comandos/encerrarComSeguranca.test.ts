import { describe, expect, it } from 'bun:test'
import {
  codigoDeSaidaParaMotivo,
  criarEncerradorSeguro,
} from '@executavel/comandos/encerrarComSeguranca'

describe('encerrarComSeguranca', () => {
  it('executa_interrupcao_salvamento_restauracao_e_mensagem_de_retomada_na_ordem', async () => {
    const passos: string[] = []
    let codigoFinal: number | undefined
    const saidas: string[] = []

    const encerrar = criarEncerradorSeguro({
      interromperExecucao: () => passos.push('interromper'),
      salvarSessoes: async () => {
        passos.push('salvar')
      },
      restaurarTerminal: () => passos.push('restaurar'),
      obterSessaoParaRetomar: () => 'sessao-abc',
      escreverSaida: (texto) => {
        passos.push('escrever')
        saidas.push(texto)
      },
      encerrarAplicacao: () => passos.push('encerrar_app'),
      finalizarProcesso: (codigo) => {
        codigoFinal = codigo
        passos.push('sair')
      },
    })

    const codigo1 = await encerrar('SIGINT')
    const codigo2 = await encerrar('SIGTERM')

    expect(codigo1).toBe(130)
    expect(codigo2).toBe(130)
    expect(codigoFinal).toBe(130)
    expect(passos).toEqual([
      'interromper',
      'salvar',
      'restaurar',
      'escrever',
      'encerrar_app',
      'sair',
    ])
    expect(saidas.join('')).toContain('Para retomar: hivecode --retomar sessao-abc')
    expect(codigoDeSaidaParaMotivo('SIGTERM')).toBe(143)
    expect(codigoDeSaidaParaMotivo('SIGHUP')).toBe(129)
    expect(codigoDeSaidaParaMotivo('normal')).toBe(0)
  })
})
