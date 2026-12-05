import type { AcaoDeComandoDeBarra, ComandoDeBarra } from '@/dominio/comandos/ComandoDeBarra'

export const comandoDetalhes: ComandoDeBarra = {
  nome: 'detalhes',
  descricao: 'Expande ou recolhe todos os grupos de chamadas de ferramenta.',
  uso: '/detalhes',
  async executar(): Promise<AcaoDeComandoDeBarra> {
    return {
      tipo: 'alternar_detalhes',
      texto: 'Exibição de detalhes de ferramentas alternada.',
    }
  },
}
