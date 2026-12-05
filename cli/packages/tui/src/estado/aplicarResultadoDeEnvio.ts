import type { AcaoDaInterface, ItemDeConversa } from '@tui/estado/EstadoDaInterface'
import type { NomeDoTema } from '@tui/temas/TemaDoHivecode'

type ResultadoDeContinuacaoDaTui = {
  readonly tipo: 'continuar'
  readonly textoSistema?: string
  readonly respostaFinal?: string
  readonly limpar?: boolean
  readonly itensCarregados?: readonly ItemDeConversa[]
  readonly provedorAtivo?: string
  readonly modeloAtivo?: string
  readonly tituloDaSessao?: string
  readonly tema?: NomeDoTema
  readonly alternarTema?: boolean
  readonly alternarDetalhes?: boolean
  readonly textoParaCopiar?: string
}

export type ResultadoDeEnvioDaTui = ResultadoDeContinuacaoDaTui | { readonly tipo: 'encerrar' }

function aplicarTemaEContexto(
  resultado: ResultadoDeContinuacaoDaTui,
  despachar: (acao: AcaoDaInterface) => void,
): void {
  if (resultado.tema !== undefined) {
    despachar({ tipo: 'DefinirTema', tema: resultado.tema })
  } else if (resultado.alternarTema) {
    despachar({ tipo: 'AlternarTema' })
  }
  const temContexto =
    resultado.provedorAtivo !== undefined ||
    resultado.modeloAtivo !== undefined ||
    resultado.tituloDaSessao !== undefined
  if (!temContexto) {
    return
  }
  despachar({
    tipo: 'AtualizarContexto',
    ...(resultado.provedorAtivo !== undefined ? { provedorAtivo: resultado.provedorAtivo } : {}),
    ...(resultado.modeloAtivo !== undefined ? { modeloAtivo: resultado.modeloAtivo } : {}),
    ...(resultado.tituloDaSessao !== undefined ? { tituloDaSessao: resultado.tituloDaSessao } : {}),
  })
}

export function aplicarResultadoDeEnvio(
  resultado: ResultadoDeEnvioDaTui,
  despachar: (acao: AcaoDaInterface) => void,
  aoEncerrar: () => void,
): void {
  if (resultado.tipo === 'encerrar') {
    aoEncerrar()
    return
  }
  if (resultado.itensCarregados !== undefined) {
    despachar({ tipo: 'CarregarItens', itens: resultado.itensCarregados })
  } else if (resultado.limpar) {
    despachar({ tipo: 'LimparConversa' })
  }
  if (resultado.alternarDetalhes) {
    despachar({ tipo: 'AlternarDetalhesTodosGrupos' })
  }
  aplicarTemaEContexto(resultado, despachar)
  if (resultado.respostaFinal !== undefined) {
    despachar({ tipo: 'RegistrarRespostaDoAssistente', texto: resultado.respostaFinal })
    return
  }
  if (resultado.textoSistema !== undefined) {
    despachar({ tipo: 'RegistrarMensagemDeSistema', texto: resultado.textoSistema })
    return
  }
  despachar({ tipo: 'FinalizarTurno' })
}
