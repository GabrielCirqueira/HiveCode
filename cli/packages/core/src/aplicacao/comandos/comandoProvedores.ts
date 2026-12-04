import type {
  AcaoDeComandoDeBarra,
  ComandoDeBarra,
  ContextoDeComandoDeBarra,
} from '@/dominio/comandos/ComandoDeBarra'
import type { EstadoDoProvedor } from '@/dominio/provedores/EstadoDoProvedor'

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
      return 'inoperante (chave inválida)'
    case 'esgotado':
      return 'esgotado'
  }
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
        `#${item.prioridade} ${item.provedorId} (${item.modelo}) — ${formatarEstado(item.ligado, item.estado)}`,
    )
    return {
      tipo: 'mensagem',
      texto: `Estado do pool de provedores:\n${linhas.join('\n')}`,
    }
  },
}
