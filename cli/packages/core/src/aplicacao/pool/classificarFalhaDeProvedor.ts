import { ChaveDeProvedorInvalida } from '../../dominio/erros/ChaveDeProvedorInvalida'
import { ErroDeComunicacaoComProvedor } from '../../dominio/erros/ErroDeComunicacaoComProvedor'
import { LimiteDoProvedorAtingido } from '../../dominio/erros/LimiteDoProvedorAtingido'
import type { ConfiguracaoDeProvedor } from '../../dominio/provedores/Configuracao'
import type { EstadoDoProvedor } from '../../dominio/provedores/EstadoDoProvedor'
import type { ResultadoDoUso } from '../../dominio/provedores/RegistroDeUso'
import {
  calcularResetEmUtcParaLimite,
  calcularResetParaFalhaTemporaria,
} from './calcularEsperaAteReset'

export type DecisaoDeFalhaDeProvedor =
  | {
      readonly tipo: 'fazer_fallback'
      readonly novoEstado: EstadoDoProvedor
      readonly resultadoDoUso: ResultadoDoUso
      readonly resetEmUtc?: string
      readonly mensagemDeErroAoUsuario?: string
    }
  | {
      readonly tipo: 'propagar'
    }

export function classificarFalhaDeProvedor(
  configuracao: ConfiguracaoDeProvedor,
  erro: unknown,
  agoraEmMs: number,
): DecisaoDeFalhaDeProvedor {
  if (erro instanceof LimiteDoProvedorAtingido) {
    if (configuracao.tipoDeCota === 'credito_unico') {
      return {
        tipo: 'fazer_fallback',
        novoEstado: { situacao: 'esgotado', motivo: erro.message },
        resultadoDoUso: 'limite',
      }
    }
    const resetEmUtc = calcularResetEmUtcParaLimite(agoraEmMs, erro.resetEmUtc)
    return {
      tipo: 'fazer_fallback',
      novoEstado: { situacao: 'em_espera', resetEmUtc, motivo: erro.message },
      resultadoDoUso: 'limite',
      resetEmUtc,
    }
  }
  if (erro instanceof ChaveDeProvedorInvalida) {
    return {
      tipo: 'fazer_fallback',
      novoEstado: { situacao: 'inoperante', motivo: erro.message },
      resultadoDoUso: 'chave_invalida',
      mensagemDeErroAoUsuario: erro.message,
    }
  }
  if (erro instanceof ErroDeComunicacaoComProvedor && erro.ehTemporario) {
    const resetEmUtc = calcularResetParaFalhaTemporaria(agoraEmMs)
    return {
      tipo: 'fazer_fallback',
      novoEstado: { situacao: 'em_espera', resetEmUtc, motivo: erro.message },
      resultadoDoUso: 'erro',
      resetEmUtc,
    }
  }
  return { tipo: 'propagar' }
}
