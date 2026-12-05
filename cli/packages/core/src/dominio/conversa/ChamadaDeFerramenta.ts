export type ChamadaDeFerramenta = {
  readonly id: string
  readonly nome: string
  readonly argumentos: Readonly<Record<string, unknown>>
  readonly metadadosDoProvedor?: Readonly<Record<string, unknown>>
}
