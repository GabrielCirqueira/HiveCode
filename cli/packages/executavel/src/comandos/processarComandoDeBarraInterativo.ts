import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { AplicacaoMontada } from '@executavel/composicao/montarAplicacao'
import {
  type AcaoDeComandoDeBarra,
  exportarSessaoParaMarkdown,
  type Mensagem,
  type Sessao,
} from '@hivecode/core'

export type EstadoDaSessaoInterativa = {
  sessao: Sessao
  historico: readonly Mensagem[]
}

async function aplicarAcaoDeSessao(
  acao: Extract<
    AcaoDeComandoDeBarra,
    {
      readonly tipo:
        | 'nova_sessao'
        | 'retomar_sessao'
        | 'renomear_sessao'
        | 'apagar_sessao'
        | 'exportar_sessao'
    }
  >,
  aplicacao: AplicacaoMontada,
  estado: EstadoDaSessaoInterativa,
): Promise<void> {
  if (acao.tipo === 'nova_sessao') {
    estado.historico = []
    estado.sessao = aplicacao.sessaoAtiva.criarNova(`sessao-${Date.now()}`, undefined, {
      diretorio: aplicacao.diretorioDoProjeto,
    })
    return
  }
  if (acao.tipo === 'retomar_sessao') {
    const carregada = await aplicacao.sessaoAtiva.retomarPorPrefixo(acao.sessaoId)
    if (carregada) {
      estado.sessao = carregada
      estado.historico = carregada.mensagens
    }
    return
  }
  if (acao.tipo === 'renomear_sessao') {
    estado.sessao = await aplicacao.sessaoAtiva.renomear(estado.sessao, acao.titulo)
    return
  }
  if (acao.tipo === 'apagar_sessao' && acao.confirmado) {
    await aplicacao.sessaoAtiva.apagar(estado.sessao.id)
    estado.historico = []
    estado.sessao = aplicacao.sessaoAtiva.criarNova(`sessao-${Date.now()}`, undefined, {
      diretorio: aplicacao.diretorioDoProjeto,
    })
    return
  }
  if (acao.tipo === 'exportar_sessao') {
    const destino = resolve(aplicacao.diretorioDoProjeto, acao.caminho ?? `${estado.sessao.id}.md`)
    writeFileSync(destino, exportarSessaoParaMarkdown(estado.sessao), 'utf8')
  }
}

export async function processarComandoDeBarraInterativo(
  entrada: string,
  aplicacao: AplicacaoMontada,
  estado: EstadoDaSessaoInterativa,
  escrever: (texto: string) => void,
): Promise<boolean> {
  const acao = await aplicacao.comandosDeBarra.executar(
    entrada,
    aplicacao.criarContextoDeComando(estado.sessao.id),
  )
  escrever(`${acao.texto}\n`)
  switch (acao.tipo) {
    case 'encerrar':
      return true
    case 'limpar_contexto':
      estado.historico = []
      return false
    case 'trocar_modelo':
      aplicacao.trocarModelo(acao.provedorId, acao.modelo)
      return false
    case 'nova_sessao':
    case 'retomar_sessao':
    case 'renomear_sessao':
    case 'apagar_sessao':
    case 'exportar_sessao':
      await aplicarAcaoDeSessao(acao, aplicacao, estado)
      return false
    case 'trocar_tema':
    case 'alternar_detalhes':
    case 'copiar_respostas':
    case 'mensagem':
      return false
  }
}
