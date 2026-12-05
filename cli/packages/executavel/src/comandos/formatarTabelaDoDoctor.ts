import {
  type ConfiguracaoDeProvedor,
  obterCaminhoPadraoDoBancoDeSessoes,
  obterDiretorioPadraoDeLogs,
} from '@hivecode/core'

export type EstadoDeVerificacao = 'ok' | 'falha' | 'ignorado'

export type LinhaDeDiagnostico = {
  readonly provedorId: string
  readonly modelo: string
  readonly rotulo: string
  readonly detalhe: string
  readonly chave: EstadoDeVerificacao
  readonly conexao: EstadoDeVerificacao
  readonly modeloExiste: EstadoDeVerificacao
  readonly ferramentas: EstadoDeVerificacao
  readonly streaming: EstadoDeVerificacao
  readonly pronto: boolean
  readonly sugestoes?: readonly string[]
}

function simbolo(estado: EstadoDeVerificacao): string {
  if (estado === 'ok') {
    return '✓'
  }
  if (estado === 'falha') {
    return '✗'
  }
  return '-'
}

export function formatarTabelaDoDoctor(linhas: readonly LinhaDeDiagnostico[]): readonly string[] {
  const saida: string[] = ['  Provedor           Chave Conexão Modelo Ferram. Stream  Resumo']
  for (const item of linhas) {
    const nome = item.provedorId.slice(0, 18).padEnd(18)
    const colunas = [
      simbolo(item.chave).padEnd(5),
      simbolo(item.conexao).padEnd(7),
      simbolo(item.modeloExiste).padEnd(6),
      simbolo(item.ferramentas).padEnd(7),
      simbolo(item.streaming).padEnd(7),
    ].join(' ')
    saida.push(
      `  ${nome} ${colunas} [${item.rotulo}] ${item.provedorId} (${item.modelo}) — ${item.detalhe}`,
    )
    if (item.sugestoes && item.sugestoes.length > 0) {
      saida.push(`    Sugestões de modelo: ${item.sugestoes.join(', ')}`)
    }
  }
  return saida
}

export function criarLinhaLocalDoDoctor(
  provedor: ConfiguracaoDeProvedor,
  tipo: 'desligado' | 'sem_chave' | 'offline',
): LinhaDeDiagnostico {
  const base = {
    provedorId: provedor.id,
    modelo: provedor.modelo,
    conexao: 'ignorado' as const,
    modeloExiste: 'ignorado' as const,
    ferramentas: 'ignorado' as const,
    streaming: 'ignorado' as const,
  }
  if (tipo === 'desligado') {
    return {
      ...base,
      rotulo: 'desligado',
      detalhe: `privacidade: ${provedor.privacidade}`,
      chave: 'ignorado',
      pronto: false,
    }
  }
  if (tipo === 'sem_chave') {
    return {
      ...base,
      rotulo: 'sem chave',
      detalhe: `defina ${provedor.variavelDaChave} no .env ou ~/.config/hivecode/.env`,
      chave: 'falha',
      pronto: false,
    }
  }
  return {
    ...base,
    rotulo: 'ok',
    detalhe: 'chave configurada (offline)',
    chave: 'ok',
    pronto: true,
  }
}

export function montarRodapeDoDoctor(
  resultados: readonly LinhaDeDiagnostico[],
  exigeTodosOk: boolean,
  diretorioHome: string,
  duracaoMs: number,
): { readonly linhas: readonly string[]; readonly codigoDeSaida: number } {
  const linhas: string[] = [
    `Sessões: ${obterCaminhoPadraoDoBancoDeSessoes(diretorioHome)}`,
    `Logs: ${obterDiretorioPadraoDeLogs(diretorioHome)}`,
    `Diagnóstico em ${duracaoMs}ms`,
  ]
  const prontos = resultados.filter((r) => r.pronto).length
  const ligadosComFalha = resultados.filter((r) => r.rotulo !== 'desligado' && !r.pronto).length
  if (prontos === 0) {
    linhas.push(
      'Status: nenhum provedor utilizável. Preencha o .env, ligue um provedor em providers.json e tente de novo.',
    )
    return { linhas, codigoDeSaida: 1 }
  }
  const falhouAlgum = exigeTodosOk && ligadosComFalha > 0
  linhas.push(
    `Status: ${falhouAlgum ? 'atenção' : 'pronto'} (${prontos} provedor(es) utilizável(is)).`,
  )
  return { linhas, codigoDeSaida: falhouAlgum ? 1 : 0 }
}
