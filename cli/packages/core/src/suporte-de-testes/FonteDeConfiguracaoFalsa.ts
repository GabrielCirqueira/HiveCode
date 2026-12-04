import type { ConfiguracaoDoHivecode } from '../dominio/Configuracao'
import type { FonteDeConfiguracao } from '../portas/FonteDeConfiguracao'

export class FonteDeConfiguracaoFalsa implements FonteDeConfiguracao {
  private configuracao: ConfiguracaoDoHivecode

  constructor(configuracao: ConfiguracaoDoHivecode = { provedores: [] }) {
    this.configuracao = configuracao
  }

  definir(configuracao: ConfiguracaoDoHivecode): void {
    this.configuracao = configuracao
  }

  async carregar(): Promise<ConfiguracaoDoHivecode> {
    return this.configuracao
  }
}

