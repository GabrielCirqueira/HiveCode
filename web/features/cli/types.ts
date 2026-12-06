export interface PlataformaReleaseCli {
  plataforma: string
  url: string
  sha256: string
  comando: string
}

export interface ManifestoVersaoCli {
  versao: string
  data: string
  notas: string[]
  plataformas: Record<string, PlataformaReleaseCli>
}
