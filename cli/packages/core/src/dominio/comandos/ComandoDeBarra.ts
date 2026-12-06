import type { ResumoDeSessao } from '@/dominio/conversa/Sessao'
import type { ResultadoDeDesfazer } from '@/dominio/ferramentas/AlteracaoDeArquivo'
import type { ResumoDeEstadoDoProvedor } from '@/dominio/provedores/EstadoDoProvedor'
import type { ResumoDeUsoPorProvedor } from '@/dominio/provedores/RegistroDeUso'

export type AcaoDeComandoDeBarra =
  | { readonly tipo: 'mensagem'; readonly texto: string }
  | { readonly tipo: 'limpar_contexto'; readonly texto: string }
  | { readonly tipo: 'nova_sessao'; readonly texto: string }
  | {
      readonly tipo: 'trocar_modelo'
      readonly provedorId: string
      readonly modelo?: string
      readonly texto: string
    }
  | { readonly tipo: 'retomar_sessao'; readonly sessaoId: string; readonly texto: string }
  | { readonly tipo: 'trocar_tema'; readonly tema?: string; readonly texto: string }
  | { readonly tipo: 'alternar_detalhes'; readonly texto: string }
  | { readonly tipo: 'copiar_respostas'; readonly quantidade: number; readonly texto: string }
  | { readonly tipo: 'renomear_sessao'; readonly titulo: string; readonly texto: string }
  | { readonly tipo: 'apagar_sessao'; readonly confirmado: boolean; readonly texto: string }
  | { readonly tipo: 'exportar_sessao'; readonly caminho?: string; readonly texto: string }
  | { readonly tipo: 'encerrar'; readonly texto: string }

export type ResumoDeComandoDeBarra = {
  readonly nome: string
  readonly descricao: string
  readonly uso: string
}

export type ContextoDeComandoDeBarra = {
  readonly sessaoAtualId: string
  readonly listarEstadosDosProvedores: () => Promise<readonly ResumoDeEstadoDoProvedor[]>
  readonly resumirUso: () => readonly ResumoDeUsoPorProvedor[]
  readonly desfazerUltimaAlteracao: () => Promise<ResultadoDeDesfazer>
  readonly listarSessoes: () => Promise<readonly ResumoDeSessao[]>
  readonly existeSessao: (id: string) => Promise<boolean>
  readonly listarComandos: () => readonly ResumoDeComandoDeBarra[]
  readonly obterStatusDaConta?: () => Promise<string>
  readonly marcarSessaoPrivada?: (idDaSessao: string) => void
  readonly enviarRelatorio?: (
    idDaSessao: string,
    opcoes: { readonly nota: string; readonly apenasResumo: boolean; readonly consentir?: boolean },
  ) => Promise<string>
}

export interface ComandoDeBarra {
  readonly nome: string
  readonly descricao: string
  readonly uso: string
  executar(argumentos: string, contexto: ContextoDeComandoDeBarra): Promise<AcaoDeComandoDeBarra>
}
