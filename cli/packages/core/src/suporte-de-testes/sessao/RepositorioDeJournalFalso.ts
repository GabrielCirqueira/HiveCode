import type { RegistroDeSessao } from '@/dominio/sessao/RegistroDeSessao'
import type {
  RepositorioDeJournal,
  ResultadoDoAcrescimo,
  ResumoDeJournal,
} from '@/portas/sessao/RepositorioDeJournal'

export class RepositorioDeJournalFalso implements RepositorioDeJournal {
  readonly gravados: { readonly id: string; readonly registro: RegistroDeSessao }[] = []
  falhar = false
  resultado: ResultadoDoAcrescimo = 'gravado'

  async acrescentar(idDaSessao: string, registro: RegistroDeSessao): Promise<ResultadoDoAcrescimo> {
    if (this.falhar) {
      throw new Error('disco cheio')
    }
    this.gravados.push({ id: idDaSessao, registro })
    return this.resultado
  }

  async listar(): Promise<readonly ResumoDeJournal[]> {
    return this.gravados.map((item) => ({ id: item.id, tamanhoBytes: 1 }))
  }

  async lerLinhas(idDaSessao: string, aoLerLinha: (linha: string) => void): Promise<void> {
    for (const item of this.gravados) {
      if (item.id === idDaSessao) {
        aoLerLinha(JSON.stringify(item.registro))
      }
    }
  }
}
