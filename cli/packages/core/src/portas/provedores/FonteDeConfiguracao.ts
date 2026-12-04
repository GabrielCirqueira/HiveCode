import type { ConfiguracaoDoHivecode } from '../../dominio/provedores/Configuracao'

export interface FonteDeConfiguracao {
  carregar(): Promise<ConfiguracaoDoHivecode>
}
