import type { Mensagem } from '@/dominio/conversa/Mensagem'
import type { ResumoDeSessao, Sessao } from '@/dominio/conversa/Sessao'

export type ResolucaoDePrefixoDeSessao =
  | { readonly tipo: 'encontrada'; readonly resumo: ResumoDeSessao }
  | { readonly tipo: 'nao_encontrada' }
  | { readonly tipo: 'ambigua'; readonly candidatas: readonly ResumoDeSessao[] }

export function resolverSessaoPorPrefixo(
  resumos: readonly ResumoDeSessao[],
  termo: string,
): ResolucaoDePrefixoDeSessao {
  const normalizado = termo.trim()
  if (normalizado.length === 0) {
    return { tipo: 'nao_encontrada' }
  }
  const exata = resumos.find((item) => item.id === normalizado)
  if (exata) {
    return { tipo: 'encontrada', resumo: exata }
  }
  const candidatas = resumos.filter((item) => item.id.startsWith(normalizado))
  if (candidatas.length === 1 && candidatas[0]) {
    return { tipo: 'encontrada', resumo: candidatas[0] }
  }
  if (candidatas.length > 1) {
    return { tipo: 'ambigua', candidatas }
  }
  return { tipo: 'nao_encontrada' }
}

export function extrairPreviaDaSessao(mensagens: readonly Mensagem[]): string {
  for (let i = mensagens.length - 1; i >= 0; i--) {
    const msg = mensagens[i]
    if (!msg || (msg.papel !== 'usuario' && msg.papel !== 'assistente')) {
      continue
    }
    const linha = msg.conteudo.replace(/\s+/gu, ' ').trim()
    if (linha.length > 0) {
      return linha.length > 120 ? `${linha.slice(0, 119)}…` : linha
    }
  }
  return ''
}

function formatarMensagemEmMarkdown(mensagem: Mensagem): string | undefined {
  if (mensagem.papel === 'sistema') {
    return undefined
  }
  if (mensagem.papel === 'usuario') {
    return `## Você\n\n${mensagem.conteudo.trim()}`
  }
  if (mensagem.papel === 'assistente') {
    const chamadas = (mensagem.chamadasDeFerramenta ?? []).map((c) => `- \`${c.nome}\``)
    const partes = [
      mensagem.conteudo.trim(),
      chamadas.length > 0 ? chamadas.join('\n') : '',
    ].filter((p) => p.length > 0)
    return partes.length > 0 ? `## Hivecode\n\n${partes.join('\n\n')}` : undefined
  }
  const resumo = mensagem.conteudo.trim().slice(0, 240)
  return resumo.length > 0 ? `> Ferramenta: ${resumo.replace(/\n/gu, ' ')}` : undefined
}

export function exportarSessaoParaMarkdown(sessao: Sessao): string {
  const cabecalho = [
    `# ${sessao.titulo}`,
    '',
    `- **ID:** \`${sessao.id}\``,
    `- **Criada em:** ${sessao.criadaEmUtc}`,
    `- **Atualizada em:** ${sessao.atualizadaEmUtc}`,
    ...(sessao.diretorio ? [`- **Diretório:** \`${sessao.diretorio}\``] : []),
    ...(sessao.provedorFixo ? [`- **Provedor:** ${sessao.provedorFixo}`] : []),
    '',
    '---',
  ]
  const corpo = sessao.mensagens
    .map(formatarMensagemEmMarkdown)
    .filter((item): item is string => item !== undefined)
  return `${[...cabecalho, '', ...corpo].join('\n\n')}\n`
}
