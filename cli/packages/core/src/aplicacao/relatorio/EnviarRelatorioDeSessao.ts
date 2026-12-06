import {
  type ContextoDoPacote,
  montarPacoteDoRelatorio,
  prepararConteudoDoRelatorio,
} from '@/aplicacao/relatorio/montarPacoteDoRelatorio'
import {
  formatarResumoDoRelatorio,
  prepararRegistrosDoRelatorio,
} from '@/aplicacao/relatorio/prepararRegistrosDoRelatorio'
import { ErroDeServidorWeb } from '@/dominio/erros/ErroDeServidorWeb'
import type { PendenciaDeRelatorio } from '@/dominio/relatorio/PendenciaDeRelatorio'
import { criarRegistroDeSessao, type RegistroDeSessao } from '@/dominio/sessao/RegistroDeSessao'
import type { RepositorioDeJournal } from '@/portas/sessao/RepositorioDeJournal'
import type { ClienteDeIngestaoDeSessao } from '@/portas/sincronizacao/ClienteDeIngestaoDeSessao'

type CredencialDoRelatorio = {
  readonly urlServidor: string
  readonly credencial: string
  readonly email?: string
}

export type PedidoDeRelatorio = PendenciaDeRelatorio & {
  readonly jaConfirmado?: boolean
  readonly apenasResumo?: boolean
}

export type ResultadoDoRelatorio = {
  readonly situacao: 'enviado' | 'pendente' | 'sem_vinculo' | 'cancelado' | 'vazio' | 'falha'
  readonly resumo: string
  readonly link?: string
}

export type DependenciasDoEnvioDeRelatorio = {
  readonly journal: RepositorioDeJournal
  readonly cliente: ClienteDeIngestaoDeSessao
  readonly obterCredencial: () => CredencialDoRelatorio | undefined
  readonly confirmar: (resumo: string) => Promise<boolean>
  readonly guardarPendente: (pedido: PendenciaDeRelatorio) => Promise<void>
  readonly agora?: () => string
  readonly contextoDoPacote?: ContextoDoPacote
}

export async function enviarRelatorioDeSessao(
  pedido: PedidoDeRelatorio,
  deps: DependenciasDoEnvioDeRelatorio,
): Promise<ResultadoDoRelatorio> {
  const linhas: string[] = []
  await deps.journal.lerLinhas(pedido.idDaSessao, (linha) => {
    linhas.push(linha)
  })
  if (linhas.length === 0) {
    return { situacao: 'vazio', resumo: 'Não há journal desta sessão para reportar.' }
  }
  const preparado = prepararRegistrosDoRelatorio(linhas, pedido.semConteudo)
  const limitado = prepararConteudoDoRelatorio(preparado.registros)
  const credencial = deps.obterCredencial()
  const resumoBase = formatarResumoDoRelatorio({
    quantidade: limitado.registros.length,
    bytes: preparado.bytes,
    segredos: preparado.segredos,
    arquivos: preparado.arquivos,
    servidor: credencial?.urlServidor ?? 'sem servidor',
    conta: credencial?.email ?? 'sem conta',
  })
  const resumo = limitado.aviso ? `${resumoBase}\n${limitado.aviso}` : resumoBase
  if (pedido.apenasResumo) {
    return { situacao: 'cancelado', resumo }
  }
  if (!pedido.jaConfirmado && !(await deps.confirmar(resumo))) {
    return { situacao: 'cancelado', resumo }
  }
  if (!credencial) {
    return {
      situacao: 'sem_vinculo',
      resumo: `${resumo}\nExecute hivecode login para vincular a conta.`,
    }
  }
  return await publicarOuGuardar({
    pedido,
    registros: limitado.registros,
    credencial,
    resumo,
    deps,
  })
}

async function publicarOuGuardar(entrada: {
  pedido: PedidoDeRelatorio
  registros: readonly RegistroDeSessao[]
  credencial: CredencialDoRelatorio
  resumo: string
  deps: DependenciasDoEnvioDeRelatorio
}): Promise<ResultadoDoRelatorio> {
  const { pedido, registros, credencial, resumo, deps } = entrada
  try {
    const uuid = await publicar(pedido, registros, credencial, deps)
    const link = `${credencial.urlServidor}/app/relatorios/${uuid}`
    return { situacao: 'enviado', resumo, link }
  } catch (erro) {
    return await tratarFalha(erro, pedido, resumo, deps)
  }
}

async function publicar(
  pedido: PedidoDeRelatorio,
  registros: readonly RegistroDeSessao[],
  credencial: CredencialDoRelatorio,
  deps: DependenciasDoEnvioDeRelatorio,
): Promise<string> {
  const meta = await deps.cliente.atualizarMetadados({
    urlServidor: credencial.urlServidor,
    credencial: credencial.credencial,
    idLocal: pedido.idDaSessao,
    ...(pedido.nota ? { titulo: pedido.nota } : {}),
    origem: 'relatorio',
  })
  const pacote = montarPacoteDoRelatorio(registros, deps.contextoDoPacote)
  const base = criarRegistroDeSessao(
    {
      sequencia: (registros.at(-1)?.sequencia ?? -1) + 1,
      instante: deps.agora?.() ?? new Date().toISOString(),
    },
    'relatorio_enviado',
    { id: meta.uuid },
  )
  const registro = { ...base, dados: { id: meta.uuid, pacote } } as unknown as RegistroDeSessao
  await enviarEmLotes(deps.cliente, credencial, pedido.idDaSessao, [...registros, registro])
  await deps.journal.acrescentar(pedido.idDaSessao, registro)
  return meta.uuid
}

async function enviarEmLotes(
  cliente: ClienteDeIngestaoDeSessao,
  credencial: CredencialDoRelatorio,
  idLocal: string,
  registros: readonly RegistroDeSessao[],
): Promise<void> {
  for (let inicio = 0; inicio < registros.length; inicio += 50) {
    await cliente.enviarLote({
      urlServidor: credencial.urlServidor,
      credencial: credencial.credencial,
      idLocal,
      registros: registros.slice(inicio, inicio + 50),
    })
  }
}

async function tratarFalha(
  erro: unknown,
  pedido: PedidoDeRelatorio,
  resumo: string,
  deps: DependenciasDoEnvioDeRelatorio,
): Promise<ResultadoDoRelatorio> {
  if (erro instanceof ErroDeServidorWeb && erro.codigoServidor === 'rede_indisponivel') {
    await deps.guardarPendente(pedido)
    return {
      situacao: 'pendente',
      resumo: `${resumo}\nSem rede. O relatório ficou pendente e será enviado no próximo início.`,
    }
  }
  if (erro instanceof ErroDeServidorWeb && erro.statusHttp === 401) {
    return {
      situacao: 'sem_vinculo',
      resumo: `${resumo}\nExecute hivecode login para vincular a conta.`,
    }
  }
  const mensagem = erro instanceof Error ? erro.message : 'Falha ao enviar o relatório.'
  return { situacao: 'falha', resumo: `${resumo}\n${mensagem}` }
}
