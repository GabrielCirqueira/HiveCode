import { describe, expect, it } from 'bun:test'
import {
  criarRegistroDeSessao,
  TIPOS_DE_REGISTRO_DE_SESSAO,
} from '@/dominio/sessao/RegistroDeSessao'
import {
  tiposDeRegistroDocumentados,
  validarRegistroDeSessao,
} from '@/infra/sessoes/esquemaDoRegistroDeSessao'

const contexto = { sequencia: 0, instante: '2026-12-06T18:00:00.000Z' }

describe('esquemaDoRegistroDeSessao', () => {
  it('aceita_sessao_iniciada_e_rejeita_registro_invalido', () => {
    const registro = criarRegistroDeSessao(contexto, 'sessao_iniciada', {
      ambiente: {
        versaoDoCli: '0.2.3',
        sistema: 'linux',
        bun: '1.4.5',
        shell: 'zsh',
        projeto: { nome: 'HiveCode' },
        git: { branch: 'main', commit: 'abc' },
      },
    })
    const valido = validarRegistroDeSessao(registro)
    expect(valido.ok).toBe(true)

    const invalido = validarRegistroDeSessao({
      versaoDoFormato: 1,
      sequencia: -1,
      instante: 'agora',
      tipo: 'desconhecido',
      dados: {},
    })
    expect(invalido.ok).toBe(false)
    if (!invalido.ok) {
      expect(invalido.motivos.length).toBeGreaterThan(0)
    }
  })

  it('o_esquema_lista_os_mesmos_tipos_do_dominio', () => {
    expect(tiposDeRegistroDocumentados()).toEqual([...TIPOS_DE_REGISTRO_DE_SESSAO])
    const mensagem = criarRegistroDeSessao(contexto, 'mensagem_do_usuario', { texto: 'oi' })
    expect(validarRegistroDeSessao(mensagem).ok).toBe(true)
    const reinicio = criarRegistroDeSessao(contexto, 'resposta_reiniciada', {})
    expect(validarRegistroDeSessao(reinicio).ok).toBe(true)
  })
})
