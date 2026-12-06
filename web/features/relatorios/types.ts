export type ResumoDoRelatorio = {
  contagens?: { eventos?: number; erros?: number }
  primeiroErro?: { sequencia: number; mensagem: string } | null
  ultimaFerramenta?: { sequencia: number; nome: string } | null
  provedorNoErro?: { de: string; para: string; motivo: string } | null
}

export type Anotacao = {
  uuid: string
  sequenciaDoEvento: number | null
  texto: string
  criadoEm: string
}

export type RelatorioListado = {
  uuid: string
  sessaoUuid: string
  titulo: string
  nota: string | null
  estado: 'novo' | 'em_analise' | 'corrigido' | 'descartado'
  causa: string | null
  eventoEmFoco: number | null
  resumo: ResumoDoRelatorio
  criadoEm: string
  resolvidoEm: string | null
}

export type RelatorioDetalhado = RelatorioListado & {
  anotacoes: Anotacao[]
}
