import { executarChamadaDeFerramenta } from '@/aplicacao/agente/executarChamadaDeFerramenta'
import { RegistroDeChamadasRepetidas } from '@/aplicacao/agente/RegistroDeChamadasRepetidas'
import type { RegistroDeFerramentas } from '@/aplicacao/agente/RegistroDeFerramentas'
import type { AvaliadorDePermissao } from '@/aplicacao/permissoes/AvaliadorDePermissao'
import type {
  ResultadoDaVerificacao,
  VerificadorDeProjeto,
} from '@/aplicacao/verificacao/VerificadorDeProjeto'
import type { ChamadaDeFerramenta } from '@/dominio/conversa/ChamadaDeFerramenta'
import type { Mensagem } from '@/dominio/conversa/Mensagem'
import type { ContextoDeExecucao } from '@/dominio/ferramentas/ContextoDeExecucao'
import type { BarramentoDeEventos } from '@/portas/observabilidade/BarramentoDeEventos'

const LIMITE_DE_FALHAS_SEGUIDAS = 5
const FERRAMENTAS_DE_EDICAO = new Set(['editarArquivo', 'escreverArquivo'])

export type EstadoDaExecucaoDoLoop = {
  falhasSeguidas: number
  ultimasFalhas: string[]
  houveEdicaoDesdeVerificacao: boolean
  rodadasDeVerificacaoUsadas: number
  ultimaVerificacao?: ResultadoDaVerificacao
  readonly repeticoes: RegistroDeChamadasRepetidas
}

export type ContextoDeLoteDeChamadas = {
  readonly chamadas: readonly ChamadaDeFerramenta[]
  readonly historico: Mensagem[]
  readonly registro: RegistroDeFerramentas
  readonly contextoDeExecucao: ContextoDeExecucao
  readonly avaliadorDePermissao?: AvaliadorDePermissao
  readonly barramentoDeEventos?: BarramentoDeEventos
  readonly segredos: readonly string[]
  readonly estado: EstadoDaExecucaoDoLoop
  readonly aoAtualizarHistorico?: (mensagens: readonly Mensagem[]) => void
}

export function criarEstadoDaExecucaoDoLoop(): EstadoDaExecucaoDoLoop {
  return {
    falhasSeguidas: 0,
    ultimasFalhas: [],
    houveEdicaoDesdeVerificacao: false,
    rodadasDeVerificacaoUsadas: 0,
    repeticoes: new RegistroDeChamadasRepetidas(),
  }
}

function atualizarEstadoAposChamada(
  estado: EstadoDaExecucaoDoLoop,
  nome: string,
  sucesso: boolean,
  motivoFalha?: string,
): void {
  if (sucesso) {
    estado.falhasSeguidas = 0
    estado.ultimasFalhas = []
    if (FERRAMENTAS_DE_EDICAO.has(nome)) {
      estado.houveEdicaoDesdeVerificacao = true
    }
    return
  }
  estado.falhasSeguidas += 1
  estado.ultimasFalhas.push(`${nome}: ${motivoFalha ?? 'falhou'}`)
}

export async function executarLoteDeChamadas(
  ctx: ContextoDeLoteDeChamadas,
): Promise<string | undefined> {
  let houveLimiteDeRepeticao = false
  for (const chamada of ctx.chamadas) {
    const resultado = await executarChamadaDeFerramenta({
      chamada,
      registro: ctx.registro,
      contextoDeExecucao: ctx.contextoDeExecucao,
      avaliadorDePermissao: ctx.avaliadorDePermissao,
      barramentoDeEventos: ctx.barramentoDeEventos,
      segredos: ctx.segredos,
      registroDeRepeticoes: ctx.estado.repeticoes,
    })
    ctx.historico.push(resultado.mensagem)
    ctx.aoAtualizarHistorico?.([...ctx.historico])
    atualizarEstadoAposChamada(ctx.estado, chamada.nome, resultado.sucesso, resultado.motivoFalha)
    houveLimiteDeRepeticao = houveLimiteDeRepeticao || Boolean(resultado.atingiuLimiteDeRepeticao)
    if (ctx.estado.falhasSeguidas >= LIMITE_DE_FALHAS_SEGUIDAS) {
      return `O modelo não está conseguindo avançar (${LIMITE_DE_FALHAS_SEGUIDAS} falhas seguidas). Detalhes: ${ctx.estado.ultimasFalhas.slice(-3).join(' · ')}`
    }
  }
  if (houveLimiteDeRepeticao) {
    ctx.historico.push({
      papel: 'sistema',
      conteudo:
        'Pare de repetir a mesma chamada de ferramenta e responda diretamente ao usuário com o que você já sabe.',
    })
  }
  return undefined
}

export function montarResultadoDoLoop(
  respostaFinal: string,
  passosExecutados: number,
  historico: readonly Mensagem[],
  extras: { readonly provedorId?: string; readonly verificacao?: ResultadoDaVerificacao } = {},
): {
  readonly respostaFinal: string
  readonly passosExecutados: number
  readonly historico: readonly Mensagem[]
  readonly ultimoProvedorId?: string
  readonly resultadoDaVerificacao?: ResultadoDaVerificacao
} {
  return {
    respostaFinal,
    passosExecutados,
    historico: [...historico],
    ...(extras.provedorId !== undefined ? { ultimoProvedorId: extras.provedorId } : {}),
    ...(extras.verificacao !== undefined ? { resultadoDaVerificacao: extras.verificacao } : {}),
  }
}

export async function verificarAposEdicaoSeNecessario(
  verificador: VerificadorDeProjeto | undefined,
  historico: Mensagem[],
  contexto: ContextoDeExecucao,
  estado: EstadoDaExecucaoDoLoop,
): Promise<boolean> {
  if (!verificador?.ativo || !estado.houveEdicaoDesdeVerificacao) {
    return false
  }
  estado.houveEdicaoDesdeVerificacao = false
  const resultado = await verificador.verificar(contexto)
  estado.ultimaVerificacao = resultado
  if (resultado.passou || estado.rodadasDeVerificacaoUsadas >= verificador.rodadasDeCorrecao) {
    return false
  }
  estado.rodadasDeVerificacaoUsadas += 1
  historico.push({
    papel: 'sistema',
    conteudo: `A verificação falhou. Corrija e responda de novo.\n\n${resultado.saidaTruncada}`,
  })
  return true
}
