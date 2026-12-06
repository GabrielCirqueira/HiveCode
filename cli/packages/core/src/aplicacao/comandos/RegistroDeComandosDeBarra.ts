import { comandoAjuda } from '@/aplicacao/comandos/comandoAjuda'
import { comandoApagar } from '@/aplicacao/comandos/comandoApagar'
import { comandoConta } from '@/aplicacao/comandos/comandoConta'
import { comandoCopiar } from '@/aplicacao/comandos/comandoCopiar'
import { comandoDesfazer } from '@/aplicacao/comandos/comandoDesfazer'
import { comandoDetalhes } from '@/aplicacao/comandos/comandoDetalhes'
import { comandoExportar } from '@/aplicacao/comandos/comandoExportar'
import { comandoLimpar } from '@/aplicacao/comandos/comandoLimpar'
import { comandoModelo } from '@/aplicacao/comandos/comandoModelo'
import { comandoNova } from '@/aplicacao/comandos/comandoNova'
import { comandoPrivado } from '@/aplicacao/comandos/comandoPrivado'
import { comandoProvedores } from '@/aplicacao/comandos/comandoProvedores'
import { comandoRenomear } from '@/aplicacao/comandos/comandoRenomear'
import { comandoReportar } from '@/aplicacao/comandos/comandoReportar'
import { comandoSair } from '@/aplicacao/comandos/comandoSair'
import { comandoSessoes } from '@/aplicacao/comandos/comandoSessoes'
import { comandoTema } from '@/aplicacao/comandos/comandoTema'
import { comandoUso } from '@/aplicacao/comandos/comandoUso'
import type {
  AcaoDeComandoDeBarra,
  ComandoDeBarra,
  ContextoDeComandoDeBarra,
  ResumoDeComandoDeBarra,
} from '@/dominio/comandos/ComandoDeBarra'

function separarComandoEArgumentos(entrada: string): {
  readonly nome: string
  readonly argumentos: string
} {
  const semBarra = entrada.trim().slice(1).trim()
  const indiceEspaco = semBarra.search(/\s/)
  if (indiceEspaco === -1) {
    return { nome: semBarra.toLowerCase(), argumentos: '' }
  }
  return {
    nome: semBarra.slice(0, indiceEspaco).toLowerCase(),
    argumentos: semBarra.slice(indiceEspaco + 1).trim(),
  }
}

export class RegistroDeComandosDeBarra {
  private readonly comandos = new Map<string, ComandoDeBarra>()

  registrar(comando: ComandoDeBarra): this {
    this.comandos.set(comando.nome.toLowerCase(), comando)
    return this
  }

  ehComandoDeBarra(entrada: string): boolean {
    return entrada.trim().startsWith('/')
  }

  listar(): readonly ResumoDeComandoDeBarra[] {
    return Array.from(this.comandos.values())
      .map((item) => ({
        nome: item.nome,
        descricao: item.descricao,
        uso: item.uso,
      }))
      .sort((a, b) => a.nome.localeCompare(b.nome))
  }

  async executar(
    entrada: string,
    contexto: ContextoDeComandoDeBarra,
  ): Promise<AcaoDeComandoDeBarra> {
    const { nome, argumentos } = separarComandoEArgumentos(entrada)
    const comando = this.comandos.get(nome)
    if (!comando) {
      return {
        tipo: 'mensagem',
        texto: `Comando "/${nome}" não reconhecido. Digite /ajuda para ver os comandos disponíveis.`,
      }
    }
    return await comando.executar(argumentos, contexto)
  }
}

export function criarRegistroPadraoDeComandosDeBarra(): RegistroDeComandosDeBarra {
  return new RegistroDeComandosDeBarra()
    .registrar(comandoModelo)
    .registrar(comandoProvedores)
    .registrar(comandoUso)
    .registrar(comandoLimpar)
    .registrar(comandoNova)
    .registrar(comandoDesfazer)
    .registrar(comandoSessoes)
    .registrar(comandoTema)
    .registrar(comandoDetalhes)
    .registrar(comandoCopiar)
    .registrar(comandoRenomear)
    .registrar(comandoApagar)
    .registrar(comandoExportar)
    .registrar(comandoConta)
    .registrar(comandoPrivado)
    .registrar(comandoReportar)
    .registrar(comandoAjuda)
    .registrar(comandoSair)
}
