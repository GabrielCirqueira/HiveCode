type CategoriaDeFerramenta = 'lidos' | 'listados' | 'buscas' | 'editados' | 'comandos'

export type DescritorDeFerramenta = {
  readonly categoria: CategoriaDeFerramenta
  readonly verbo: string
}

const MAPA_DE_FERRAMENTAS: Readonly<Record<string, DescritorDeFerramenta>> = {
  lerArquivo: { categoria: 'lidos', verbo: 'Lendo' },
  listarArquivos: { categoria: 'listados', verbo: 'Listando' },
  buscarTexto: { categoria: 'buscas', verbo: 'Buscando' },
  buscarArquivos: { categoria: 'buscas', verbo: 'Buscando' },
  editarArquivo: { categoria: 'editados', verbo: 'Editando' },
  escreverArquivo: { categoria: 'editados', verbo: 'Editando' },
  executarComando: { categoria: 'comandos', verbo: 'Executando comando' },
  verificacao: { categoria: 'comandos', verbo: 'Verificando' },
}

export function descreverFerramenta(nome: string): DescritorDeFerramenta {
  return MAPA_DE_FERRAMENTAS[nome] ?? { categoria: 'comandos', verbo: `Executando ${nome}` }
}
