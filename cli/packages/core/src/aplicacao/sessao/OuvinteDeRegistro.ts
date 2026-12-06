import { mapearEventoParaRegistro } from '@/dominio/sessao/mapearEventoParaRegistro'
import type { RegistroDeSessao } from '@/dominio/sessao/RegistroDeSessao'
import type { BarramentoDeEventos } from '@/portas/observabilidade/BarramentoDeEventos'
import type { RepositorioDeJournal } from '@/portas/sessao/RepositorioDeJournal'

export class OuvinteDeRegistro {
  private readonly fila: RegistroDeSessao[] = []
  private sequencia = 0
  private gravando = false
  private avisouFalha = false
  private avisouLimite = false
  private avisouProximidade = false

  constructor(
    private readonly idDaSessao: string,
    private readonly repositorio: RepositorioDeJournal,
    private readonly avisar: (mensagem: string) => void,
    private readonly agoraEmIso: () => string,
  ) {}

  inscrever(barramento: BarramentoDeEventos): () => void {
    return barramento.inscrever((evento) => {
      const registro = mapearEventoParaRegistro(evento, {
        sequencia: this.sequencia,
        instante: this.agoraEmIso(),
      })
      if (!registro) {
        return
      }
      this.sequencia += 1
      this.enfileirar(registro)
    })
  }

  registrar(registro: RegistroDeSessao): void {
    this.sequencia = Math.max(this.sequencia, registro.sequencia + 1)
    this.enfileirar(registro)
  }

  private enfileirar(registro: RegistroDeSessao): void {
    this.fila.push(registro)
    void this.drenar()
  }

  private async drenar(): Promise<void> {
    if (this.gravando) {
      return
    }
    this.gravando = true
    try {
      while (this.fila.length > 0) {
        const atual = this.fila.shift()
        if (!atual) {
          break
        }
        await this.gravar(atual)
      }
    } finally {
      this.gravando = false
      if (this.fila.length > 0) {
        void this.drenar()
      }
    }
  }

  private async gravar(registro: RegistroDeSessao): Promise<void> {
    try {
      const resultado = await this.repositorio.acrescentar(this.idDaSessao, registro)
      this.avisarResultado(resultado)
    } catch {
      if (!this.avisouFalha) {
        this.avisouFalha = true
        this.avisar('Não foi possível gravar o journal da sessão. O trabalho continua.')
      }
    }
  }

  private avisarResultado(resultado: 'gravado' | 'proximo_do_limite' | 'limite_atingido'): void {
    if (resultado === 'proximo_do_limite' && !this.avisouProximidade) {
      this.avisouProximidade = true
      this.avisar('O journal da sessão está perto do limite de 50 MB.')
    }
    if (resultado === 'limite_atingido' && !this.avisouLimite) {
      this.avisouLimite = true
      this.avisar('O journal da sessão atingiu 50 MB. Novos registros não serão gravados.')
    }
  }
}
