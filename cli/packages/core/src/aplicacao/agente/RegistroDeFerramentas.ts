import { z } from 'zod'
import type { DefinicaoDeFerramenta } from '../../dominio/conversa/Conversa'
import type { Ferramenta } from '../../portas/agente/Ferramenta'

export class RegistroDeFerramentas {
  private readonly ferramentas = new Map<string, Ferramenta<unknown>>()

  registrar<Argumentos>(ferramenta: Ferramenta<Argumentos>): this {
    this.ferramentas.set(ferramenta.nome, ferramenta as Ferramenta<unknown>)
    return this
  }

  obter(nome: string): Ferramenta<unknown> | undefined {
    return this.ferramentas.get(nome)
  }

  listarNomes(): readonly string[] {
    return Array.from(this.ferramentas.keys()).sort()
  }

  listarDefinicoes(): readonly DefinicaoDeFerramenta[] {
    return Array.from(this.ferramentas.values()).map((ferramenta) => ({
      nome: ferramenta.nome,
      descricao: ferramenta.descricao,
      parametrosJson: z.toJSONSchema(ferramenta.esquema) as Readonly<Record<string, unknown>>,
    }))
  }
}
