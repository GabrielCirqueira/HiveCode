import { homedir } from 'node:os'
import { cwd } from 'node:process'
import { lerPreferenciasDaWeb } from '@executavel/composicao/preferenciasDaWeb'
import {
  carregarConfiguracaoDeProjeto,
  type PreferenciasSincronizadas,
  resolverPreferencias,
} from '@hivecode/core'

function doProjeto(): PreferenciasSincronizadas {
  const projeto = carregarConfiguracaoDeProjeto(cwd())
  return {
    ...(projeto.limiteDePassos !== undefined ? { limiteDePassos: projeto.limiteDePassos } : {}),
    ...(projeto.verificacao ? { verificacaoQuando: projeto.verificacao.quando } : {}),
    ...(projeto.relatorio ? { relatorioExcluir: projeto.relatorio.excluir } : {}),
  }
}

export function saidaDaOrigem(diretorioHome?: string): string {
  const linhas = resolverPreferencias(doProjeto(), lerPreferenciasDaWeb(diretorioHome ?? homedir()))
  return `${linhas.map((item) => `${item.chave}=${item.valor} (${item.origem})`).join('\n')}\n`
}
