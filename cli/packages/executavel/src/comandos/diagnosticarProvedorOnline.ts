import {
  buscarModelosDoProvedor,
  type ResultadoDeVerificacaoDeModelo,
  sugerirModelosParecidos,
} from '@executavel/comandos/atualizarCatalogoDeModelos'
import {
  executarTesteDeFerramentas,
  type ResultadoDoTesteDeFerramentas,
} from '@executavel/comandos/executarTesteDeFerramentas'
import type {
  EstadoDeVerificacao,
  LinhaDeDiagnostico,
} from '@executavel/comandos/formatarTabelaDoDoctor'
import {
  type CapacidadeDeProvedor,
  type ConfiguracaoDeProvedor,
  type LeitorDeChavesDeAmbiente,
  ocultarSegredos,
} from '@hivecode/core'

const TEMPO_LIMITE_CONEXAO_MS = 5_000

export type ContextoDeDiagnostico = {
  readonly leitor: LeitorDeChavesDeAmbiente
  readonly offline: boolean
  readonly ferramentas: boolean
  readonly atualizar: boolean
  readonly buscarHttp: typeof fetch
  readonly capacidades: Record<string, CapacidadeDeProvedor>
  readonly substituicoes: Record<string, string>
}

async function consultarModelosComTimeout(
  provedor: ConfiguracaoDeProvedor,
  chave: string,
  buscarHttp: typeof fetch,
): Promise<{
  readonly status?: number
  readonly modelos?: readonly string[]
  readonly erroRede?: boolean
}> {
  const controlador = new AbortController()
  const temporizador = setTimeout(() => controlador.abort(), TEMPO_LIMITE_CONEXAO_MS)
  try {
    return await buscarModelosDoProvedor(provedor, chave, buscarHttp, controlador.signal)
  } catch {
    return { erroRede: true }
  } finally {
    clearTimeout(temporizador)
  }
}

function criarLinhaDeFalhaSimples(
  provedor: ConfiguracaoDeProvedor,
  detalhe: string,
  chave: EstadoDeVerificacao,
): LinhaDeDiagnostico {
  return {
    provedorId: provedor.id,
    modelo: provedor.modelo,
    rotulo: 'erro',
    detalhe,
    chave,
    conexao: 'falha',
    modeloExiste: 'ignorado',
    ferramentas: 'ignorado',
    streaming: 'ignorado',
    pronto: false,
  }
}

function estadoBooleano(ativo: boolean | undefined): EstadoDeVerificacao {
  if (ativo === undefined) {
    return 'ignorado'
  }
  return ativo ? 'ok' : 'falha'
}

function montarDetalheOnline(
  provedor: ConfiguracaoDeProvedor,
  status: number | undefined,
  erroFerramenta: string | undefined,
  modeloAusente: boolean,
): string {
  if (erroFerramenta) {
    return `ferramentas: ${erroFerramenta}`
  }
  if (modeloAusente) {
    return `modelo "${provedor.modelo}" não listado`
  }
  if (status !== undefined && status >= 200 && status < 300) {
    return 'conexão OK'
  }
  return `HTTP ${status} — confira urlBase e modelo em providers.json`
}

function verificarModeloSeSolicitado(
  provedor: ConfiguracaoDeProvedor,
  modelos: readonly string[] | undefined,
  contexto: ContextoDeDiagnostico,
): ResultadoDeVerificacaoDeModelo | undefined {
  if (!contexto.atualizar || !modelos || modelos.length === 0) {
    return undefined
  }
  const resultado = sugerirModelosParecidos(provedor, modelos)
  if (!resultado.existe && resultado.sugestoes[0]) {
    contexto.substituicoes[provedor.id] = resultado.sugestoes[0]
  }
  return resultado
}

function montarLinhaOnline(opcoes: {
  readonly provedor: ConfiguracaoDeProvedor
  readonly status: number | undefined
  readonly verifModelo: ResultadoDeVerificacaoDeModelo | undefined
  readonly teste: ResultadoDoTesteDeFerramentas | undefined
  readonly segredos: readonly string[]
}): LinhaDeDiagnostico {
  const { provedor, status, verifModelo, teste, segredos } = opcoes
  const conexaoOk = status !== undefined && status >= 200 && status < 300
  const ferramentasOk = teste ? teste.capacidade.suportaFerramentas : true
  const modeloOk = verifModelo ? verifModelo.existe : true
  const pronto = conexaoOk && ferramentasOk && modeloOk
  const detalhe = montarDetalheOnline(provedor, status, teste?.capacidade.erro, !modeloOk)
  const rotulo = pronto ? 'ok' : conexaoOk ? 'aviso' : 'erro'
  return {
    provedorId: provedor.id,
    modelo: provedor.modelo,
    rotulo,
    detalhe: ocultarSegredos(detalhe, segredos),
    chave: 'ok',
    conexao: estadoBooleano(conexaoOk),
    modeloExiste: estadoBooleano(verifModelo?.existe),
    ferramentas: estadoBooleano(teste?.capacidade.suportaFerramentas),
    streaming: estadoBooleano(teste?.capacidade.suportaStreaming),
    pronto,
    ...(verifModelo && verifModelo.sugestoes.length > 0
      ? { sugestoes: verifModelo.sugestoes }
      : {}),
  }
}

export async function diagnosticarProvedorOnline(
  provedor: ConfiguracaoDeProvedor,
  chave: string,
  contexto: ContextoDeDiagnostico,
): Promise<LinhaDeDiagnostico> {
  const consulta = await consultarModelosComTimeout(provedor, chave, contexto.buscarHttp)
  if (consulta.erroRede) {
    return criarLinhaDeFalhaSimples(
      provedor,
      'falha de rede ou timeout — verifique conexão e urlBase',
      'ok',
    )
  }
  if (consulta.status === 401 || consulta.status === 403) {
    return criarLinhaDeFalhaSimples(
      provedor,
      `chave recusada (HTTP ${consulta.status}) — confira ${provedor.variavelDaChave}`,
      'falha',
    )
  }
  const verifModelo = verificarModeloSeSolicitado(provedor, consulta.modelos, contexto)
  const teste = contexto.ferramentas
    ? await executarTesteDeFerramentas({ provedor, chave, buscarHttp: contexto.buscarHttp })
    : undefined
  if (teste) {
    contexto.capacidades[provedor.id] = teste.capacidade
  }
  return montarLinhaOnline({
    provedor,
    status: consulta.status,
    verifModelo,
    teste,
    segredos: contexto.leitor.listarSegredosConhecidos(),
  })
}
