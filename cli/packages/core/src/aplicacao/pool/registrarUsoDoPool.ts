import type { JanelaDeTokensPorMinuto } from '@/aplicacao/pool/JanelaDeTokensPorMinuto'
import type { RespostaDeConversa } from '@/dominio/conversa/Conversa'
import type { ConfiguracaoDeProvedor } from '@/dominio/provedores/Configuracao'
import type { RegistroDeUso, ResultadoDoUso } from '@/dominio/provedores/RegistroDeUso'
import type { RegistradorDeUso } from '@/portas/provedores/RegistradorDeUso'
import type { Relogio } from '@/portas/sistema/Relogio'

export type DadosDeRegistroDoPool = {
  readonly configuracao: ConfiguracaoDeProvedor
  readonly resultado: ResultadoDoUso
  readonly statusHttp?: number
  readonly resposta?: RespostaDeConversa
  readonly resetEmUtc?: string
}

function montarRegistroDeUso(dados: DadosDeRegistroDoPool, relogio: Relogio): RegistroDeUso {
  const base: RegistroDeUso = {
    provedorId: dados.configuracao.id,
    modelo: dados.configuracao.modelo,
    resultado: dados.resultado,
    ocorridoEmUtc: relogio.agoraEmIsoUtc(),
    ...(dados.statusHttp !== undefined ? { statusHttp: dados.statusHttp } : {}),
  }
  const comTokens = dados.resposta?.uso
    ? {
        ...base,
        tokensDeEntrada: dados.resposta.uso.entrada,
        tokensDeSaida: dados.resposta.uso.saida,
      }
    : base
  return dados.resetEmUtc !== undefined ? { ...comTokens, resetEmUtc: dados.resetEmUtc } : comTokens
}

export async function registrarUsoDoPool(
  registrador: RegistradorDeUso | undefined,
  relogio: Relogio,
  dados: DadosDeRegistroDoPool,
): Promise<boolean> {
  if (!registrador) {
    return false
  }
  try {
    await registrador.registrar(montarRegistroDeUso(dados, relogio))
    return true
  } catch {
    return false
  }
}

export async function registrarSucessoDoPool(opcoes: {
  readonly configuracao: ConfiguracaoDeProvedor
  readonly resposta: RespostaDeConversa
  readonly tokensEstimados: number
  readonly janelaDeTokens: JanelaDeTokensPorMinuto
  readonly relogio: Relogio
  readonly registrador?: RegistradorDeUso
}): Promise<RespostaDeConversa> {
  const comProvedor =
    opcoes.resposta.provedorId !== undefined
      ? opcoes.resposta
      : { ...opcoes.resposta, provedorId: opcoes.configuracao.id }
  const tokens = comProvedor.uso
    ? comProvedor.uso.entrada + comProvedor.uso.saida
    : opcoes.tokensEstimados
  opcoes.janelaDeTokens.registrar(
    opcoes.configuracao.id,
    tokens,
    opcoes.relogio.agoraEmMilissegundos(),
  )
  await registrarUsoDoPool(opcoes.registrador, opcoes.relogio, {
    configuracao: opcoes.configuracao,
    resultado: 'ok',
    resposta: comProvedor,
  })
  return comProvedor
}
