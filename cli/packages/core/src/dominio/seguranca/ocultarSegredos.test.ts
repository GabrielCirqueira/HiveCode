import { describe, expect, it } from 'bun:test'
import type { Mensagem } from '@/dominio/conversa/Mensagem'
import type { EventoDoAgente } from '@/dominio/eventos/EventoDoAgente'
import { ocultarSegredos } from '@/dominio/seguranca/ocultarSegredos'
import {
  ocultarSegredosEmEvento,
  ocultarSegredosEmMensagem,
} from '@/dominio/seguranca/ocultarSegredosEmEstruturas'

describe('Filtro de segredos do domínio', () => {
  it('substitui_chaves_conhecidas_em_qualquer_texto', () => {
    const texto = 'Falha ao chamar provedor com chave segredo-super-123456 e segredo-super.'

    const limpo = ocultarSegredos(texto, ['segredo-super', 'segredo-super-123456'])

    expect(limpo).toBe('Falha ao chamar provedor com chave [REDIGIDO] e [REDIGIDO].')
  })

  it('ignora_segredos_muito_curtos_para_evitar_falsos_positivos', () => {
    const limpo = ocultarSegredos('ok, abc funcionando', ['ok', 'abc', '   '])

    expect(limpo).toBe('ok, abc funcionando')
  })

  it('redige_padroes_comuns_de_bearer_chaves_de_api_e_linhas_env', () => {
    const entrada = [
      'Authorization: Bearer token-secreto-xyz',
      'chave=sk-proj1234567890',
      'groq=gsk_abcdef12345678',
      'GROQ_API_KEY=valor_confidencial_99',
    ].join('\n')

    const limpo = ocultarSegredos(entrada, [])

    expect(limpo).not.toContain('token-secreto-xyz')
    expect(limpo).not.toContain('sk-proj1234567890')
    expect(limpo).not.toContain('gsk_abcdef12345678')
    expect(limpo).not.toContain('valor_confidencial_99')
    expect(limpo).toContain('Bearer [REDIGIDO]')
    expect(limpo).toContain('GROQ_API_KEY=[REDIGIDO]')
  })

  it('filtra_segredos_em_eventos_do_agente', () => {
    const segredos = ['minha-chave-9999']
    const eventoTexto: EventoDoAgente = {
      tipo: 'TextoRecebido',
      trecho: 'valor: minha-chave-9999',
    }
    const eventoErro: EventoDoAgente = {
      tipo: 'ErroOcorrido',
      mensagem: 'erro usando minha-chave-9999',
    }
    const eventoAprovacao: EventoDoAgente = {
      tipo: 'AprovacaoSolicitada',
      acao: 'executarComando',
      detalhe: 'curl -H "Authorization: Bearer minha-chave-9999"',
    }
    const eventoTroca: EventoDoAgente = {
      tipo: 'ProvedorTrocado',
      de: 'groq',
      para: 'cerebras',
      modeloDe: 'llama',
      modeloPara: 'llama',
      motivo: 'limite',
    }

    expect(ocultarSegredosEmEvento(eventoTexto, segredos)).toEqual({
      tipo: 'TextoRecebido',
      trecho: 'valor: [REDIGIDO]',
    })
    expect(ocultarSegredosEmEvento(eventoErro, segredos)).toEqual({
      tipo: 'ErroOcorrido',
      mensagem: 'erro usando [REDIGIDO]',
    })
    expect(ocultarSegredosEmEvento(eventoAprovacao, segredos)).toEqual({
      tipo: 'AprovacaoSolicitada',
      acao: 'executarComando',
      detalhe: 'curl -H "Authorization: Bearer [REDIGIDO]"',
    })
    expect(ocultarSegredosEmEvento(eventoTroca, segredos)).toEqual(eventoTroca)
  })

  it('filtra_segredos_no_conteudo_e_nos_argumentos_das_mensagens_ao_modelo', () => {
    const segredos = ['chave-secreta-abc']
    const mensagem: Mensagem = {
      papel: 'assistente',
      conteudo: 'Lido do .env: chave-secreta-abc',
      chamadaId: 'call-1',
      chamadasDeFerramenta: [
        {
          id: 'call-1',
          nome: 'executarComando',
          argumentos: {
            comando: 'echo chave-secreta-abc',
            extras: ['chave-secreta-abc', { token: 'chave-secreta-abc' }],
            tentativas: 1,
          },
        },
      ],
    }

    const limpa = ocultarSegredosEmMensagem(mensagem, segredos)

    expect(limpa.conteudo).toBe('Lido do .env: [REDIGIDO]')
    expect(limpa.chamadaId).toBe('call-1')
    expect(limpa.chamadasDeFerramenta?.[0]?.argumentos).toEqual({
      comando: 'echo [REDIGIDO]',
      extras: ['[REDIGIDO]', { token: '[REDIGIDO]' }],
      tentativas: 1,
    })
  })
})
