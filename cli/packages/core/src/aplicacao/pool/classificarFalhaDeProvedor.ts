import {
  COOLDOWN_ERRO_DE_PROVEDOR_EM_MS,
  calcularResetEmUtcParaLimite,
  calcularResetParaErroDeProvedor,
  calcularResetParaFalhaTemporaria,
} from '@/aplicacao/pool/calcularEsperaAteReset'
import { ChaveDeProvedorInvalida } from '@/dominio/erros/ChaveDeProvedorInvalida'
import { ErroDeComunicacaoComProvedor } from '@/dominio/erros/ErroDeComunicacaoComProvedor'
import { LimiteDoProvedorAtingido } from '@/dominio/erros/LimiteDoProvedorAtingido'
import type { ConfiguracaoDeProvedor } from '@/dominio/provedores/Configuracao'
import type { EstadoDoProvedor } from '@/dominio/provedores/EstadoDoProvedor'
import type { ResultadoDoUso } from '@/dominio/provedores/RegistroDeUso'

const PADRAO_CONTEXTO_EXCEDIDO =
  /context length|too many tokens|maximum context|context_length_exceeded|prompt is too long|token limit/i

export type DecisaoDeFalhaDeProvedor =
  | {
      readonly tipo: 'fazer_fallback'
      readonly novoEstado?: EstadoDoProvedor
      readonly resultadoDoUso: ResultadoDoUso
      readonly motivoCurto: string
      readonly statusHttp?: number
      readonly resetEmUtc?: string
      readonly mensagemDeErroAoUsuario?: string
      readonly chaveDeErro400?: string
    }
  | {
      readonly tipo: 'propagar'
    }

function normalizarChaveDeErro400(detalhe: string | undefined): string {
  return (detalhe ?? '').trim().toLowerCase().replace(/\s+/g, ' ')
}

function classificarLimite(
  configuracao: ConfiguracaoDeProvedor,
  erro: LimiteDoProvedorAtingido,
  agoraEmMs: number,
): DecisaoDeFalhaDeProvedor {
  if (configuracao.tipoDeCota === 'credito_unico') {
    return {
      tipo: 'fazer_fallback',
      novoEstado: { situacao: 'esgotado', motivo: erro.message },
      resultadoDoUso: 'limite',
      motivoCurto: 'crédito esgotado',
      statusHttp: 429,
    }
  }
  const resetEmUtc = calcularResetEmUtcParaLimite(agoraEmMs, erro.resetEmUtc)
  const esperaSegundos = Math.max(1, Math.ceil((Date.parse(resetEmUtc) - agoraEmMs) / 1_000))
  return {
    tipo: 'fazer_fallback',
    novoEstado: { situacao: 'em_espera', resetEmUtc, motivo: erro.message },
    resultadoDoUso: 'limite',
    motivoCurto: `limite, volta em ${esperaSegundos}s`,
    statusHttp: 429,
    resetEmUtc,
  }
}

function classificarErro404(configuracao: ConfiguracaoDeProvedor): DecisaoDeFalhaDeProvedor {
  const motivo = `modelo não encontrado: ${configuracao.modelo}`
  return {
    tipo: 'fazer_fallback',
    novoEstado: { situacao: 'inoperante', motivo },
    resultadoDoUso: 'erro',
    motivoCurto: motivo,
    statusHttp: 404,
    mensagemDeErroAoUsuario: `Provedor "${configuracao.id}" marcado como inoperante: ${motivo}.`,
  }
}

function classificarErro400Ou422(
  erro: ErroDeComunicacaoComProvedor,
  agoraEmMs: number,
  esperaErroEmMs: number,
): DecisaoDeFalhaDeProvedor {
  const textoDeAnalise = erro.detalheHttp ?? erro.message
  if (PADRAO_CONTEXTO_EXCEDIDO.test(textoDeAnalise)) {
    return {
      tipo: 'fazer_fallback',
      resultadoDoUso: 'erro',
      motivoCurto: 'tokens_excedidos',
      ...(erro.statusHttp !== undefined ? { statusHttp: erro.statusHttp } : {}),
    }
  }
  const resetEmUtc = calcularResetParaErroDeProvedor(agoraEmMs, esperaErroEmMs)
  const motivoCurto = erro.detalheHttp ?? 'requisição rejeitada pelo provedor'
  return {
    tipo: 'fazer_fallback',
    novoEstado: { situacao: 'em_espera', resetEmUtc, motivo: erro.message },
    resultadoDoUso: 'erro',
    motivoCurto,
    ...(erro.statusHttp !== undefined ? { statusHttp: erro.statusHttp } : {}),
    resetEmUtc,
    ...(erro.statusHttp === 400
      ? { chaveDeErro400: normalizarChaveDeErro400(erro.detalheHttp) }
      : {}),
  }
}

function classificarErroDeComunicacao(
  configuracao: ConfiguracaoDeProvedor,
  erro: ErroDeComunicacaoComProvedor,
  agoraEmMs: number,
  esperaErroEmMs: number,
): DecisaoDeFalhaDeProvedor {
  if (erro.statusHttp === 404) {
    return classificarErro404(configuracao)
  }
  if (erro.statusHttp === 413) {
    return {
      tipo: 'fazer_fallback',
      resultadoDoUso: 'erro',
      motivoCurto: 'tokens_excedidos',
      statusHttp: 413,
    }
  }
  if (erro.statusHttp === 400 || erro.statusHttp === 422) {
    return classificarErro400Ou422(erro, agoraEmMs, esperaErroEmMs)
  }
  if (erro.ehTemporario) {
    const resetEmUtc = calcularResetParaFalhaTemporaria(agoraEmMs)
    return {
      tipo: 'fazer_fallback',
      novoEstado: { situacao: 'em_espera', resetEmUtc, motivo: erro.message },
      resultadoDoUso: 'erro',
      motivoCurto: erro.detalheHttp ?? 'falha temporária',
      ...(erro.statusHttp !== undefined ? { statusHttp: erro.statusHttp } : {}),
      resetEmUtc,
    }
  }
  return { tipo: 'propagar' }
}

export function classificarFalhaDeProvedor(
  configuracao: ConfiguracaoDeProvedor,
  erro: unknown,
  agoraEmMs: number,
  esperaErroEmMs = COOLDOWN_ERRO_DE_PROVEDOR_EM_MS,
): DecisaoDeFalhaDeProvedor {
  if (erro instanceof LimiteDoProvedorAtingido) {
    return classificarLimite(configuracao, erro, agoraEmMs)
  }
  if (erro instanceof ChaveDeProvedorInvalida) {
    return {
      tipo: 'fazer_fallback',
      novoEstado: { situacao: 'inoperante', motivo: erro.message },
      resultadoDoUso: 'chave_invalida',
      motivoCurto: 'chave inválida',
      statusHttp: 401,
      mensagemDeErroAoUsuario: erro.message,
    }
  }
  if (erro instanceof ErroDeComunicacaoComProvedor) {
    return classificarErroDeComunicacao(configuracao, erro, agoraEmMs, esperaErroEmMs)
  }
  return { tipo: 'propagar' }
}
