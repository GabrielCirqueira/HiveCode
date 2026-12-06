import { executarChamadaDeFerramenta } from '@/aplicacao/agente/executarChamadaDeFerramenta'
import { RegistroDeChamadasRepetidas } from '@/aplicacao/agente/RegistroDeChamadasRepetidas'
import type { RegistroDeFerramentas } from '@/aplicacao/agente/RegistroDeFerramentas'
import type { AvaliadorDePermissao } from '@/aplicacao/permissoes/AvaliadorDePermissao'
import type {
  ResultadoDaVerificacao,
  VerificadorDeProjeto,
} from '@/aplicacao/verificacao/VerificadorDeProjeto'
import type { ChamadaDeFerramenta } from '@/dominio/conversa/ChamadaDeFerramenta'
import type { RespostaDeConversa } from '@/dominio/conversa/Conversa'
import type { Mensagem } from '@/dominio/conversa/Mensagem'
import type { ContextoDeExecucao } from '@/dominio/ferramentas/ContextoDeExecucao'
import type { BarramentoDeEventos } from '@/portas/observabilidade/BarramentoDeEventos'

const LIMITE_DE_FALHAS_SEGUIDAS = 5
const FERRAMENTAS_DE_EDICAO = new Set(['editarArquivo', 'escreverArquivo'])

export type EstadoDaExecucaoDoLoop = {
  falhasSeguidas: number
  ultimasFalhas: string[]
  houveEdicaoDesdeVerificacao: boolean
  arquivosEditadosDesdeVerificacao: Set<string>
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
    arquivosEditadosDesdeVerificacao: new Set<string>(),
    rodadasDeVerificacaoUsadas: 0,
    repeticoes: new RegistroDeChamadasRepetidas(),
  }
}

function extrairCaminhoEditado(chamada: ChamadaDeFerramenta): string | undefined {
  const caminho = chamada.argumentos.caminho
  return typeof caminho === 'string' && caminho.trim().length > 0 ? caminho.trim() : undefined
}

function atualizarEstadoAposChamada(
  estado: EstadoDaExecucaoDoLoop,
  chamada: ChamadaDeFerramenta,
  sucesso: boolean,
  motivoFalha?: string,
): void {
  if (sucesso) {
    estado.falhasSeguidas = 0
    estado.ultimasFalhas = []
    if (FERRAMENTAS_DE_EDICAO.has(chamada.nome)) {
      estado.houveEdicaoDesdeVerificacao = true
      const caminho = extrairCaminhoEditado(chamada)
      if (caminho) {
        estado.arquivosEditadosDesdeVerificacao.add(caminho)
      }
    }
    return
  }
  estado.falhasSeguidas += 1
  estado.ultimasFalhas.push(`${chamada.nome}: ${motivoFalha ?? 'falhou'}`)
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
    atualizarEstadoAposChamada(ctx.estado, chamada, resultado.sucesso, resultado.motivoFalha)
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

export function anexarRespostaDoAssistenteNoHistorico(
  historico: Mensagem[],
  resposta: RespostaDeConversa,
): void {
  historico.push({
    papel: 'assistente',
    conteudo: resposta.texto,
    ...(resposta.chamadas.length > 0 ? { chamadasDeFerramenta: resposta.chamadas } : {}),
    ...(resposta.provedorId !== undefined ? { provedorId: resposta.provedorId } : {}),
  })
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

export async function finalizarOuRepetirAposVerificacao(params: {
  readonly verificador?: VerificadorDeProjeto
  readonly historico: Mensagem[]
  readonly contexto: ContextoDeExecucao
  readonly estado: EstadoDaExecucaoDoLoop
  readonly textoOriginal: string
  readonly barramento?: BarramentoDeEventos
}): Promise<
  { readonly continuar: true } | { readonly continuar: false; readonly textoFinal: string }
> {
  const { verificador, historico, contexto, estado, barramento } = params
  if (verificador?.ativo && estado.houveEdicaoDesdeVerificacao) {
    estado.houveEdicaoDesdeVerificacao = false
    const editados = Array.from(estado.arquivosEditadosDesdeVerificacao)
    estado.arquivosEditadosDesdeVerificacao.clear()
    const resultado = await verificador.verificar(contexto, editados)
    estado.ultimaVerificacao = resultado
    if (!resultado.passou && estado.rodadasDeVerificacaoUsadas < verificador.rodadasDeCorrecao) {
      estado.rodadasDeVerificacaoUsadas += 1
      barramento?.emitir({ tipo: 'RespostaReiniciada' })
      historico.push({
        papel: 'sistema',
        conteudo: `A verificação falhou (${resultado.resumo}). Corrija os erros abaixo antes de concluir.\n\n${resultado.saidaTruncada}`,
      })
      return { continuar: true }
    }
  }
  const verificacao = estado.ultimaVerificacao
  if (verificacao && !verificacao.passou) {
    barramento?.emitir({
      tipo: 'ErroOcorrido',
      mensagem: `${verificacao.resumo} — verifique os erros antes de considerar a tarefa concluída.`,
    })
  }
  return {
    continuar: false,
    textoFinal: anexarAvisoDeVerificacaoNaResposta(params.textoOriginal, verificacao),
  }
}

function anexarAvisoDeVerificacaoNaResposta(
  textoOriginal: string,
  verificacao: ResultadoDaVerificacao | undefined,
): string {
  if (!verificacao || verificacao.passou) {
    return textoOriginal
  }
  const aviso = `⚠ ${verificacao.resumo} (a tarefa terminou com erros na verificação).\n${verificacao.saidaTruncada}`
  return textoOriginal.trim().length > 0 ? `${textoOriginal}\n\n${aviso}` : aviso
}
