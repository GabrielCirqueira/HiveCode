import type { ConfiguracaoDoHivecode } from '../dominio/Configuracao'

export interface FonteDeConfiguracao {
  carregar(): Promise<ConfiguracaoDoHivecode>
}

