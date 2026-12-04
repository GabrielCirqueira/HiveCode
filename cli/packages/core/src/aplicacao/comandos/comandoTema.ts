import type {
  AcaoDeComandoDeBarra,
  ComandoDeBarra,
  ContextoDeComandoDeBarra,
} from '@/dominio/comandos/ComandoDeBarra'

export const comandoTema: ComandoDeBarra = {
  nome: 'tema',
  descricao: 'Alterna o tema da interface ou escolhe claro/escuro.',
  uso: '/tema [claro|escuro]',
  async executar(
    argumentos: string,
    _contexto: ContextoDeComandoDeBarra,
  ): Promise<AcaoDeComandoDeBarra> {
    const valor = argumentos.trim().toLowerCase()
    if (valor.length === 0 || valor === 'alternar') {
      return {
        tipo: 'trocar_tema',
        texto: 'Alternando tema da interface.',
      }
    }
    if (valor === 'claro' || valor === 'light') {
      return {
        tipo: 'trocar_tema',
        tema: 'claro',
        texto: 'Tema alterado para claro.',
      }
    }
    if (valor === 'escuro' || valor === 'dark') {
      return {
        tipo: 'trocar_tema',
        tema: 'escuro',
        texto: 'Tema alterado para escuro.',
      }
    }
    return {
      tipo: 'mensagem',
      texto: 'Uso: /tema [claro|escuro]',
    }
  },
}
