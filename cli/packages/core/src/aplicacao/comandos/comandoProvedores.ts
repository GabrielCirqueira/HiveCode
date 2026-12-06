import type {
  AcaoDeComandoDeBarra,
  ComandoDeBarra,
  ContextoDeComandoDeBarra,
} from '@/dominio/comandos/ComandoDeBarra'
import type {
  EstadoDoProvedor,
  ResumoDeEstadoDoProvedor,
} from '@/dominio/provedores/EstadoDoProvedor'

function formatarEstado(ligado: boolean, estado: EstadoDoProvedor): string {
  if (!ligado) {
    return 'desligado'
  }
  switch (estado.situacao) {
    case 'disponivel':
      return 'ativo'
    case 'em_espera':
      return `em espera até ${estado.resetEmUtc}`
    case 'inoperante':
      return `inoperante (${estado.motivo})`
    case 'esgotado':
      return 'esgotado'
  }
}

function formatarDetalhesDeCota(item: ResumoDeEstadoDoProvedor): string {
  const partes: string[] = []
  if (item.origem !== undefined) {
    partes.push(item.origem === 'env' ? '.env' : item.origem)
  }
  if (item.qualidade !== undefined) {
    partes.push(`Q${item.qualidade}`)
  }
  if (item.limiteDeContexto !== undefined) {
    partes.push(`ctx ${item.limiteDeContexto}`)
  }
  if (item.limiteDeTokensPorRequisicao !== undefined) {
    partes.push(`req ${item.limiteDeTokensPorRequisicao}`)
  }
  if (item.limiteDeTokensPorMinuto !== undefined) {
    partes.push(`min ${item.tokensUsadosNoMinuto ?? 0}/${item.limiteDeTokensPorMinuto}`)
  }
  return partes.length > 0 ? ` [${partes.join(' · ')}]` : ''
}

export const comandoProvedores: ComandoDeBarra = {
  nome: 'provedores',
  descricao: 'Mostra o estado atual do pool de provedores.',
  uso: '/provedores',
  async executar(
    _argumentos: string,
    contexto: ContextoDeComandoDeBarra,
  ): Promise<AcaoDeComandoDeBarra> {
    const estados = await contexto.listarEstadosDosProvedores()
    if (estados.length === 0) {
      return { tipo: 'mensagem', texto: 'Nenhum provedor configurado.' }
    }
    const linhas = estados.map(
      (item) =>
        `#${item.prioridade} ${item.provedorId} (${item.modelo})${formatarDetalhesDeCota(item)} — ${formatarEstado(item.ligado, item.estado)}`,
    )
    return {
      tipo: 'mensagem',
      texto: `Estado do pool de provedores:\n${linhas.join('\n')}`,
    }
  },
}
