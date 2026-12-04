import { describe, expect, it } from 'bun:test'
import { ArquivoForaDoProjeto } from '@/dominio/erros/ArquivoForaDoProjeto'
import { ChaveDeProvedorInvalida } from '@/dominio/erros/ChaveDeProvedorInvalida'
import { ErroDoHivecode } from '@/dominio/erros/ErroDoHivecode'
import { LimiteDePassosExcedido } from '@/dominio/erros/LimiteDePassosExcedido'
import { LimiteDoProvedorAtingido } from '@/dominio/erros/LimiteDoProvedorAtingido'
import { NenhumProvedorDisponivel } from '@/dominio/erros/NenhumProvedorDisponivel'

describe('Erros de domínio do Hivecode', () => {
  it('cria_erro_de_arquivo_fora_do_projeto_com_caminho_e_orientacao', () => {
    const erro = ArquivoForaDoProjeto.noCaminho('../segredo.env')

    expect(erro).toBeInstanceOf(ErroDoHivecode)
    expect(erro.name).toBe('ArquivoForaDoProjeto')
    expect(erro.codigo).toBe('ARQUIVO_FORA_DO_PROJETO')
    expect(erro.caminho).toBe('../segredo.env')
    expect(erro.message).toContain('../segredo.env')
    expect(erro.message).toContain('caminho relativo')
  })

  it('cria_erro_de_limite_do_provedor_com_horario_de_reset_em_utc', () => {
    const erro = LimiteDoProvedorAtingido.paraProvedor('groq', '2026-01-01T12:00:00.000Z')

    expect(erro).toBeInstanceOf(ErroDoHivecode)
    expect(erro.provedorId).toBe('groq')
    expect(erro.resetEmUtc).toBe('2026-01-01T12:00:00.000Z')
    expect(erro.message).toContain('groq')
    expect(erro.message).toContain('2026-01-01T12:00:00.000Z')
  })

  it('cria_erro_de_limite_do_provedor_sem_horario_de_reset', () => {
    const erro = LimiteDoProvedorAtingido.paraProvedor('openrouter')

    expect(erro.resetEmUtc).toBeUndefined()
    expect(erro.message).toContain('openrouter')
  })

  it('cria_erro_de_nenhum_provedor_disponivel_informando_proximo_reset', () => {
    const erro = NenhumProvedorDisponivel.comProximoReset('2026-01-01T13:00:00.000Z')

    expect(erro).toBeInstanceOf(ErroDoHivecode)
    expect(erro.proximoResetEmUtc).toBe('2026-01-01T13:00:00.000Z')
    expect(erro.message).toContain('2026-01-01T13:00:00.000Z')
  })

  it('cria_erro_de_limite_de_passos_excedido_com_o_teto_atingido', () => {
    const erro = LimiteDePassosExcedido.criar(20)

    expect(erro).toBeInstanceOf(ErroDoHivecode)
    expect(erro.limite).toBe(20)
    expect(erro.message).toContain('20')
  })

  it('cria_erro_de_chave_de_provedor_invalida_com_instrucao_de_diagnostico', () => {
    const erro = ChaveDeProvedorInvalida.paraProvedor('cerebras')

    expect(erro).toBeInstanceOf(ErroDoHivecode)
    expect(erro.provedorId).toBe('cerebras')
    expect(erro.message).toContain('cerebras')
    expect(erro.message).toContain('hivecode doctor')
  })
})
