export type NomeDoTema = 'escuro' | 'claro'

export type ModoDeCorDoTerminal = 'truecolor' | 'ansi256' | 'basico' | 'sem_cor'

export type AmbienteDoTerminal = Readonly<Record<string, string | undefined>>

export type CapacidadesDoTerminal = {
  readonly modoDeCor: ModoDeCorDoTerminal
  readonly suportaUnicode: boolean
  readonly temaSugerido: NomeDoTema
  readonly largura: number
  readonly altura: number
}

export type PaletaDeCores = {
  readonly fundoPrincipal: string
  readonly fundoSuperficie: string
  readonly fundoElevado: string
  readonly fundoEntrada: string
  readonly borda: string
  readonly bordaFoco: string
  readonly textoPrincipal: string
  readonly textoSecundario: string
  readonly textoSuave: string
  readonly mel: string
  readonly melBrilho: string
  readonly melSuave: string
  readonly usuario: string
  readonly assistente: string
  readonly ferramenta: string
  readonly sucesso: string
  readonly aviso: string
  readonly erro: string
}

export type ConjuntoDeIcones = {
  readonly marca: string
  readonly prompt: string
  readonly usuario: string
  readonly assistente: string
  readonly ferramenta: string
  readonly sucesso: string
  readonly erro: string
  readonly aviso: string
  readonly provedor: string
  readonly tema: string
  readonly carregando: string
  readonly separador: string
}

export type EstiloDeBordaDoTema = 'rounded' | 'single'

export type TemaDoHivecode = {
  readonly nome: NomeDoTema
  readonly modoDeCor: ModoDeCorDoTerminal
  readonly suportaUnicode: boolean
  readonly paleta: PaletaDeCores
  readonly icones: ConjuntoDeIcones
  readonly estiloDeBorda: EstiloDeBordaDoTema
}
