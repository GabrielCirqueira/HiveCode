import { ErroDoHivecode } from '@/dominio/erros/ErroDoHivecode'

export type FalhaDeTentativaDeProvedor = {
  readonly provedorId: string
  readonly motivo: string
  readonly status?: number
}

function formatarFalhaIndividual(falha: FalhaDeTentativaDeProvedor): string {
  if (falha.status !== undefined) {
    return `${falha.provedorId}: HTTP ${falha.status} ${falha.motivo}`
  }
  return `${falha.provedorId}: ${falha.motivo}`
}

export class NenhumProvedorDisponivel extends ErroDoHivecode {
  readonly proximoResetEmUtc: string | undefined
  readonly falhas: readonly FalhaDeTentativaDeProvedor[]

  private constructor(
    proximoResetEmUtc: string | undefined,
    falhas: readonly FalhaDeTentativaDeProvedor[],
    mensagem: string,
  ) {
    super('NENHUM_PROVEDOR_DISPONIVEL', mensagem)
    this.proximoResetEmUtc = proximoResetEmUtc
    this.falhas = falhas
  }

  static comProximoReset(
    proximoResetEmUtc?: string,
    falhas: readonly FalhaDeTentativaDeProvedor[] = [],
  ): NenhumProvedorDisponivel {
    const orientacao = proximoResetEmUtc
      ? `Próximo reset previsto em ${proximoResetEmUtc}. Aguarde ou habilite outro provedor em providers.json.`
      : 'Verifique suas chaves no .env ou habilite ao menos um provedor em providers.json.'
    const detalhes =
      falhas.length > 0 ? ` Falhas: ${falhas.map(formatarFalhaIndividual).join(' · ')}.` : ''
    return new NenhumProvedorDisponivel(
      proximoResetEmUtc,
      falhas,
      `Nenhum provedor de IA está disponível no momento.${detalhes} ${orientacao}`,
    )
  }
}
