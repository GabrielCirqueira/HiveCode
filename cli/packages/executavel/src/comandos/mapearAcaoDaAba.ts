import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { EstadoDaAbaBackend } from '@executavel/abas/EstadoDaAbaBackend'
import type { GestorDeAbas } from '@executavel/abas/GestorDeAbas'
import type { AplicacaoMontada } from '@executavel/composicao/montarAplicacao'
import {
  type AcaoDeComandoDeBarra,
  exportarSessaoParaMarkdown,
  salvarConfiguracaoDeUsuario,
} from '@hivecode/core'
import {
  hidratarItensDaSessao,
  normalizarNomeDoTema,
  type ResultadoDeEnvioDaTui,
} from '@hivecode/tui'

type ContextoDaAcao = {
  readonly aplicacao: AplicacaoMontada
  readonly gestor: GestorDeAbas
  readonly abaId: string
}

async function retomarSessaoNaAba(
  sessaoId: string,
  texto: string,
  contexto: ContextoDaAcao,
): Promise<ResultadoDeEnvioDaTui> {
  const estado = contexto.gestor.obter(contexto.abaId)
  const carregada = await contexto.aplicacao.sessaoAtiva.retomarPorPrefixo(sessaoId)
  if (!carregada) {
    return { tipo: 'continuar', textoSistema: `Sessão "${sessaoId}" não encontrada.` }
  }
  estado.sessao = carregada
  estado.historico = carregada.mensagens
  if (carregada.provedorFixo) {
    contexto.aplicacao.sessaoAtiva.definirProvedorFixo(carregada.id, carregada.provedorFixo)
  }
  return {
    tipo: 'continuar',
    itensCarregados: hidratarItensDaSessao(carregada.mensagens),
    tituloDaSessao: estado.sessao.titulo,
    ...(carregada.provedorFixo ? { provedorAtivo: carregada.provedorFixo } : {}),
    textoSistema: texto,
  }
}

function copiarUltimasRespostas(
  estado: EstadoDaAbaBackend,
  quantidade: number,
  texto: string,
): ResultadoDeEnvioDaTui {
  const respostas = estado.historico
    .filter((m) => m.papel === 'assistente' && m.conteudo.trim().length > 0)
    .slice(-quantidade)
    .map((m) => m.conteudo)
  if (respostas.length === 0) {
    return { tipo: 'continuar', textoSistema: 'Nenhuma resposta do assistente para copiar.' }
  }
  return { tipo: 'continuar', textoParaCopiar: respostas.join('\n\n---\n\n'), textoSistema: texto }
}

async function gerenciarSessaoNaAba(
  acao: Extract<
    AcaoDeComandoDeBarra,
    { readonly tipo: 'renomear_sessao' | 'apagar_sessao' | 'exportar_sessao' }
  >,
  contexto: ContextoDaAcao,
): Promise<ResultadoDeEnvioDaTui> {
  const estado = contexto.gestor.obter(contexto.abaId)
  if (acao.tipo === 'renomear_sessao') {
    estado.sessao = await contexto.aplicacao.sessaoAtiva.renomear(estado.sessao, acao.titulo)
    return { tipo: 'continuar', tituloDaSessao: estado.sessao.titulo, textoSistema: acao.texto }
  }
  if (acao.tipo === 'apagar_sessao') {
    if (!acao.confirmado) {
      return { tipo: 'continuar', textoSistema: acao.texto }
    }
    await contexto.aplicacao.sessaoAtiva.apagar(estado.sessao.id)
    const reiniciada = contexto.gestor.reiniciar(contexto.abaId)
    return {
      tipo: 'continuar',
      limpar: true,
      tituloDaSessao: reiniciada.sessao.titulo,
      textoSistema: acao.texto,
    }
  }
  const markdown = exportarSessaoParaMarkdown(estado.sessao)
  const destino = resolve(
    contexto.aplicacao.diretorioDoProjeto,
    acao.caminho ?? `${estado.sessao.id}.md`,
  )
  writeFileSync(destino, markdown, 'utf8')
  return { tipo: 'continuar', textoSistema: `Sessão exportada para "${destino}".` }
}

function aplicarTrocaDeTema(
  tema: string | undefined,
  texto: string,
  diretorioHome?: string,
): ResultadoDeEnvioDaTui {
  const temaNormalizado = normalizarNomeDoTema(tema)
  if (temaNormalizado) {
    salvarConfiguracaoDeUsuario({ tema: temaNormalizado }, diretorioHome)
  }
  return {
    tipo: 'continuar',
    ...(temaNormalizado !== undefined ? { tema: temaNormalizado } : { alternarTema: true }),
    textoSistema: texto,
  }
}

async function mapearAcaoDaAba(
  acao: AcaoDeComandoDeBarra,
  contexto: ContextoDaAcao,
): Promise<ResultadoDeEnvioDaTui> {
  const { aplicacao, gestor, abaId } = contexto
  const estado = gestor.obter(abaId)
  switch (acao.tipo) {
    case 'encerrar':
      return { tipo: 'encerrar' }
    case 'limpar_contexto':
      estado.historico = []
      return { tipo: 'continuar', limpar: true, textoSistema: acao.texto }
    case 'nova_sessao': {
      const reiniciada = gestor.reiniciar(abaId)
      return {
        tipo: 'continuar',
        limpar: true,
        tituloDaSessao: reiniciada.sessao.titulo,
        textoSistema: acao.texto,
      }
    }
    case 'trocar_modelo':
      aplicacao.trocarModelo(acao.provedorId, acao.modelo)
      return {
        tipo: 'continuar',
        provedorAtivo: acao.provedorId,
        ...(acao.modelo !== undefined ? { modeloAtivo: acao.modelo } : {}),
        textoSistema: acao.texto,
      }
    case 'retomar_sessao':
      return await retomarSessaoNaAba(acao.sessaoId, acao.texto, contexto)
    case 'trocar_tema':
      return aplicarTrocaDeTema(acao.tema, acao.texto, aplicacao.diretorioHome)
    case 'alternar_detalhes':
      return { tipo: 'continuar', alternarDetalhes: true, textoSistema: acao.texto }
    case 'copiar_respostas':
      return copiarUltimasRespostas(estado, acao.quantidade, acao.texto)
    case 'renomear_sessao':
    case 'apagar_sessao':
    case 'exportar_sessao':
      return await gerenciarSessaoNaAba(acao, contexto)
    case 'mensagem':
      return { tipo: 'continuar', textoSistema: acao.texto }
  }
}

export async function executarEntradaDaAba(
  entrada: string,
  sinal: AbortSignal,
  contexto: ContextoDaAcao,
): Promise<ResultadoDeEnvioDaTui> {
  const estado: EstadoDaAbaBackend = contexto.gestor.obter(contexto.abaId)
  if (contexto.aplicacao.comandosDeBarra.ehComandoDeBarra(entrada)) {
    const comando = contexto.aplicacao.criarContextoDeComando(estado.sessao.id)
    const acao = await contexto.aplicacao.comandosDeBarra.executar(entrada, comando)
    return await mapearAcaoDaAba(acao, contexto)
  }
  contexto.aplicacao.criarContextoDeComando(estado.sessao.id)
  try {
    const resultado = await contexto.aplicacao.loop.executar(entrada, {
      historicoAnterior: estado.historico,
      sinalDeCancelamento: sinal,
      aoAtualizarHistorico: (mensagens) => {
        estado.historico = mensagens
        estado.sessao = contexto.aplicacao.sessaoAtiva.registrarHistoricoEmFila(
          estado.sessao,
          mensagens,
          (erro) => {
            contexto.aplicacao.barramento.emitir({
              tipo: 'ErroOcorrido',
              mensagem: `Aviso: falha ao salvar sessão continuamente (${String(erro)}).`,
            })
          },
        )
      },
    })
    if (sinal.aborted) {
      return { tipo: 'continuar' }
    }
    estado.historico = resultado.historico
    estado.sessao = await contexto.aplicacao.sessaoAtiva.registrarHistorico(
      estado.sessao,
      resultado.historico,
    )
    return {
      tipo: 'continuar',
      respostaFinal: resultado.respostaFinal,
      tituloDaSessao: estado.sessao.titulo,
    }
  } catch (erro) {
    if (sinal.aborted) {
      return { tipo: 'continuar' }
    }
    throw erro
  }
}
