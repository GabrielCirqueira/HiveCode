import type { ConfiguracaoDoHivecode } from '@/dominio/provedores/Configuracao'

export type CapacidadeDeProvedor = {
  readonly suportaFerramentas: boolean
  readonly suportaStreaming: boolean
  readonly latenciaMs: number
  readonly modeloTestado: string
  readonly testadoEm: string
  readonly erro?: string
}

export type MapaDeCapacidades = {
  readonly provedores: Readonly<Record<string, CapacidadeDeProvedor>>
}

export function aplicarCapacidadesNaConfiguracao(
  configuracao: ConfiguracaoDoHivecode,
  capacidades: MapaDeCapacidades,
): ConfiguracaoDoHivecode {
  return {
    provedores: configuracao.provedores.map((provedor) => {
      const registro = capacidades.provedores[provedor.id]
      if (!registro || registro.modeloTestado !== provedor.modelo) {
        return provedor
      }
      if (provedor.suportaFerramentas === false) {
        return provedor
      }
      return {
        ...provedor,
        suportaFerramentas: registro.suportaFerramentas,
      }
    }),
  }
}
