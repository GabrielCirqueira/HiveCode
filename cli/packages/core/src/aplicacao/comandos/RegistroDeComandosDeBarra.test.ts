import { describe, expect, it } from 'bun:test'
import { criarRegistroPadraoDeComandosDeBarra } from '@/aplicacao/comandos/RegistroDeComandosDeBarra'
import type { ContextoDeComandoDeBarra } from '@/dominio/comandos/ComandoDeBarra'

function criarContextoFalso(
  sobrescrita: Partial<ContextoDeComandoDeBarra> = {},
): ContextoDeComandoDeBarra {
  const registro = criarRegistroPadraoDeComandosDeBarra()
  return {
    sessaoAtualId: 's1',
    listarEstadosDosProvedores: async () => [
      {
        provedorId: 'groq',
        modelo: 'llama-3.3-70b',
        prioridade: 1,
        ligado: true,
        estado: { situacao: 'disponivel' },
      },
      {
        provedorId: 'cerebras',
        modelo: 'llama-3.3-70b',
        prioridade: 2,
        ligado: true,
        estado: { situacao: 'em_espera', resetEmUtc: '2026-01-01T12:05:00.000Z', motivo: '429' },
      },
      {
        provedorId: 'google',
        modelo: 'gemini',
        prioridade: 3,
        ligado: false,
        estado: { situacao: 'disponivel' },
      },
    ],
    resumirUso: () => [
      {
        provedorId: 'groq',
        totalDeRequisicoes: 3,
        sucesso: 2,
        limite: 1,
        chaveInvalida: 0,
        erro: 0,
        tokensDeEntrada: 100,
        tokensDeSaida: 50,
      },
    ],
    desfazerUltimaAlteracao: async () => ({
      tipo: 'desfeito',
      caminho: 'src/a.ts',
      acao: 'restaurado',
    }),
    listarSessoes: async () => [
      {
        id: 's1',
        titulo: 'Sessão atual',
        criadaEmUtc: '2026-01-01T10:00:00.000Z',
        atualizadaEmUtc: '2026-01-01T10:05:00.000Z',
        quantidadeDeMensagens: 4,
      },
    ],
    existeSessao: async (id) => id === 's1',
    listarComandos: () => registro.listar(),
    ...sobrescrita,
  }
}

describe('RegistroDeComandosDeBarra', () => {
  it('executa_todos_os_dez_comandos_de_barra_e_trata_comando_desconhecido', async () => {
    const registro = criarRegistroPadraoDeComandosDeBarra()
    const contexto = criarContextoFalso()

    expect(registro.ehComandoDeBarra('/ajuda')).toBe(true)
    expect(registro.ehComandoDeBarra('olá')).toBe(false)
    expect(registro.listar()).toHaveLength(18)

    const modeloLista = await registro.executar('/modelo', contexto)
    expect(modeloLista.tipo).toBe('mensagem')
    expect(modeloLista.texto).toContain('groq')

    const modeloTroca = await registro.executar('/modelo groq llama-4', contexto)
    expect(modeloTroca).toEqual({
      tipo: 'trocar_modelo',
      provedorId: 'groq',
      modelo: 'llama-4',
      texto: 'Modelo alterado para groq (llama-4).',
    })

    const provedores = await registro.executar('/provedores', contexto)
    expect(provedores.texto).toContain('ativo')
    expect(provedores.texto).toContain('em espera até 2026-01-01T12:05:00.000Z')
    expect(provedores.texto).toContain('desligado')

    const uso = await registro.executar('/uso', contexto)
    expect(uso.texto).toContain('100 in / 50 out')

    const limpar = await registro.executar('/limpar', contexto)
    expect(limpar.tipo).toBe('limpar_contexto')

    const nova = await registro.executar('/nova', contexto)
    expect(nova).toEqual({ tipo: 'nova_sessao', texto: 'Nova sessão iniciada.' })

    const desfazer = await registro.executar('/desfazer', contexto)
    expect(desfazer.texto).toContain('src/a.ts')

    const sessoesLista = await registro.executar('/sessoes', contexto)
    expect(sessoesLista.texto).toContain('s1 (atual)')

    const sessoesRetomar = await registro.executar('/sessoes s1', contexto)
    expect(sessoesRetomar).toEqual({
      tipo: 'retomar_sessao',
      sessaoId: 's1',
      texto: 'Retomando sessão "s1".',
    })

    const temaAlternar = await registro.executar('/tema', contexto)
    expect(temaAlternar).toEqual({
      tipo: 'trocar_tema',
      texto: 'Alternando tema da interface.',
    })

    const temaClaro = await registro.executar('/tema claro', contexto)
    expect(temaClaro).toEqual({
      tipo: 'trocar_tema',
      tema: 'claro',
      texto: 'Tema alterado para claro.',
    })

    const temaEscuro = await registro.executar('/tema dark', contexto)
    expect(temaEscuro).toEqual({
      tipo: 'trocar_tema',
      tema: 'escuro',
      texto: 'Tema alterado para escuro.',
    })

    const temaNeon = await registro.executar('/tema neon', contexto)
    expect(temaNeon).toEqual({
      tipo: 'trocar_tema',
      tema: 'neon',
      texto: 'Tema alterado para neon.',
    })

    const temaInvalido = await registro.executar('/tema roxo', contexto)
    expect(temaInvalido.tipo).toBe('mensagem')
    expect(temaInvalido.texto).toContain('/tema [neon|verde|gelo|honey|claro|escuro]')

    const previa = await registro.executar('/reportar quebrou', contexto)
    expect(previa.texto).toContain('hivecode login')
    const enviado = await registro.executar('/reportar confirmar', {
      ...contexto,
      enviarRelatorio: async () => 'http://local/app/relatorios/rel-1',
    })
    expect(enviado.texto).toContain('/app/relatorios/rel-1')

    const ajuda = await registro.executar('/ajuda', contexto)
    expect(ajuda.texto).toContain('/reportar')
    expect(ajuda.texto).toContain('/provedores')
    expect(ajuda.texto).toContain('Ctrl+K')

    const detalhes = await registro.executar('/detalhes', contexto)
    expect(detalhes).toEqual({
      tipo: 'alternar_detalhes',
      texto: 'Exibição de detalhes de ferramentas alternada.',
    })

    const copiar = await registro.executar('/copiar 2', contexto)
    expect(copiar).toEqual({
      tipo: 'copiar_respostas',
      quantidade: 2,
      texto: 'Copiando últimas 2 respostas do assistente.',
    })

    const renomear = await registro.executar('/renomear Novo nome', contexto)
    expect(renomear.tipo).toBe('renomear_sessao')

    const apagar = await registro.executar('/apagar confirmar', contexto)
    expect(apagar).toEqual({
      tipo: 'apagar_sessao',
      confirmado: true,
      texto: 'Sessão atual removida. Nova sessão iniciada.',
    })

    const exportar = await registro.executar('/exportar conversa.md', contexto)
    expect(exportar).toEqual({
      tipo: 'exportar_sessao',
      caminho: 'conversa.md',
      texto: 'Sessão exportada para "conversa.md".',
    })

    const conta = await registro.executar('/conta', contexto)
    expect(conta.tipo).toBe('mensagem')

    let privada = ''
    const privado = await registro.executar('/privado', {
      ...contexto,
      marcarSessaoPrivada: (id) => {
        privada = id
      },
    })
    expect(privado.texto).toContain('privada')
    expect(privada).toBe('s1')

    const sair = await registro.executar('/sair', contexto)
    expect(sair.tipo).toBe('encerrar')

    const desconhecido = await registro.executar('/inexistente', contexto)
    expect(desconhecido.texto).toContain('não reconhecido')
  })
})
