import { ErroDoHivecode } from '@/dominio/erros/ErroDoHivecode'

export class NenhumProvedorDisponivel extends ErroDoHivecode {
  readonly proximoResetEmUtc: string | undefined

  private constructor(proximoResetEmUtc: string | undefined, mensagem: string) {
    super('NENHUM_PROVEDOR_DISPONIVEL', mensagem)
    this.proximoResetEmUtc = proximoResetEmUtc
  }

  static comProximoReset(proximoResetEmUtc?: string): NenhumProvedorDisponivel {
    const orientacao = proximoResetEmUtc
      ? `Próximo reset previsto em ${proximoResetEmUtc}. Aguarde ou habilite outro provedor em providers.json.`
      : 'Verifique suas chaves no .env ou habilite ao menos um provedor em providers.json.'
    return new NenhumProvedorDisponivel(
      proximoResetEmUtc,
      `Nenhum provedor de IA está disponível no momento. ${orientacao}`,
    )
  }
}
