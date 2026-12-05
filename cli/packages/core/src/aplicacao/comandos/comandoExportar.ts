import type { AcaoDeComandoDeBarra, ComandoDeBarra } from '@/dominio/comandos/ComandoDeBarra'

export const comandoExportar: ComandoDeBarra = {
  nome: 'exportar',
  descricao: 'Exporta a sessão atual em Markdown.',
  uso: '/exportar [arquivo.md]',
  async executar(argumentos: string): Promise<AcaoDeComandoDeBarra> {
    const caminho = argumentos.trim()
    return {
      tipo: 'exportar_sessao',
      ...(caminho.length > 0 ? { caminho } : {}),
      texto:
        caminho.length > 0
          ? `Sessão exportada para "${caminho}".`
          : 'Sessão exportada em Markdown.',
    }
  },
}
