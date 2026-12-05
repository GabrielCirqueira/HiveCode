export type FamiliaDoTema = 'neon' | 'verde' | 'gelo' | 'honey'

export type VarianteDoTema = 'escuro' | 'claro'

export type NomeDoTema =
  | 'escuro'
  | 'claro'
  | 'neon'
  | 'neon-claro'
  | 'verde'
  | 'verde-claro'
  | 'gelo'
  | 'gelo-claro'
  | 'honey'
  | 'honey-claro'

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
  readonly destaqueSecundario: string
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

export type FormaDasBordas = 'reta' | 'arredondada'

export type EstiloDeRotulo = 'colchetes' | 'simples'

export type CaracteresDeBorda = {
  readonly cantoSE: string
  readonly cantoSD: string
  readonly cantoIE: string
  readonly cantoID: string
  readonly horizontal: string
  readonly vertical: string
  readonly juncaoE: string
  readonly juncaoD: string
}

export type EstiloDeBordaDoTema = 'rounded' | 'single' | 'double'

export type TemaDoHivecode = {
  readonly nome: NomeDoTema
  readonly familia: FamiliaDoTema
  readonly variante: VarianteDoTema
  readonly modoDeCor: ModoDeCorDoTerminal
  readonly suportaUnicode: boolean
  readonly formaDasBordas: FormaDasBordas
  readonly estiloDeRotulo: EstiloDeRotulo
  readonly caracteresDeBorda: CaracteresDeBorda
  readonly destaqueLateral: string
  readonly separador: string
  readonly paleta: PaletaDeCores
  readonly icones: ConjuntoDeIcones
  readonly estiloDeBorda: EstiloDeBordaDoTema
}
