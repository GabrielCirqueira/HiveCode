import type {
  AcaoDeComandoDeBarra,
  ComandoDeBarra,
  ContextoDeComandoDeBarra,
} from '@/dominio/comandos/ComandoDeBarra'

const TEMAS_VALIDOS: Readonly<Record<string, string>> = {
  claro: 'claro',
  light: 'claro',
  escuro: 'escuro',
  dark: 'escuro',
  neon: 'neon',
  'neon-claro': 'neon-claro',
  verde: 'verde',
  'verde-claro': 'verde-claro',
  gelo: 'gelo',
  'gelo-claro': 'gelo-claro',
  honey: 'honey',
  'honey-claro': 'honey-claro',
}

export const comandoTema: ComandoDeBarra = {
  nome: 'tema',
  descricao: 'Alterna ou escolhe o tema (neon, verde, gelo, honey, claro, escuro).',
  uso: '/tema [neon|verde|gelo|honey|claro|escuro]',
  async executar(
    argumentos: string,
    _contexto: ContextoDeComandoDeBarra,
  ): Promise<AcaoDeComandoDeBarra> {
    const valor = argumentos.trim().toLowerCase()
    if (valor.length === 0 || valor === 'alternar') {
      return { tipo: 'trocar_tema', texto: 'Alternando tema da interface.' }
    }
    const tema = TEMAS_VALIDOS[valor]
    if (tema) {
      return { tipo: 'trocar_tema', tema, texto: `Tema alterado para ${tema}.` }
    }
    return { tipo: 'mensagem', texto: 'Uso: /tema [neon|verde|gelo|honey|claro|escuro]' }
  },
}
