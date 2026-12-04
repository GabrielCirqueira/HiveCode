import type {
  AcaoDePermissao,
  ConsultaDePermissao,
  RegraDePermissao,
  TipoDeAlvoDePermissao,
} from '../../dominio/seguranca/Permissao'

const PESO_CORRESPONDENCIA_EXATA = 10_000
const PESO_FERRAMENTA_ESPECIFICA = 1_000
const PESO_CARACTERE_LITERAL = 10

const PRIORIDADE_DE_SEGURANCA: Readonly<Record<AcaoDePermissao, number>> = {
  negar: 3,
  perguntar: 2,
  permitir: 1,
}

function escaparRegex(texto: string): string {
  return texto.replace(/[.+^${}()|[\]\\]/g, '\\$&')
}

function normalizarAlvo(valor: string, tipoDeAlvo: TipoDeAlvoDePermissao): string {
  const aparado = valor.trim()
  if (tipoDeAlvo === 'caminho') {
    return aparado.replaceAll('\\', '/').replace(/^\.\//, '').replace(/\/+$/, '')
  }
  return aparado.replace(/\s+/g, ' ')
}

function compilarPadraoDePermissao(padrao: string, tipoDeAlvo: TipoDeAlvoDePermissao): RegExp {
  const normalizado = normalizarAlvo(padrao, tipoDeAlvo)
  const marcadorDuplo = '__CORINGA_DUPLO__'
  const marcadorSimples = '__CORINGA_SIMPLES__'
  const marcadorUnico = '__CORINGA_UNICO__'
  const protegido = normalizado
    .replaceAll('**', marcadorDuplo)
    .replaceAll('*', marcadorSimples)
    .replaceAll('?', marcadorUnico)
  const curingaSimples = tipoDeAlvo === 'caminho' ? '[^/]*' : '.*'
  const corpo = escaparRegex(protegido)
    .replaceAll(marcadorDuplo, '.*')
    .replaceAll(marcadorSimples, curingaSimples)
    .replaceAll(marcadorUnico, tipoDeAlvo === 'caminho' ? '[^/]' : '.')
  return new RegExp(`^${corpo}$`)
}

function regraCorrespondeAConsulta(
  regra: RegraDePermissao,
  consulta: ConsultaDePermissao,
): boolean {
  if (regra.tipoDeAlvo !== consulta.tipoDeAlvo) {
    return false
  }
  if (regra.ferramenta !== '*' && regra.ferramenta !== consulta.ferramenta) {
    return false
  }
  const expressao = compilarPadraoDePermissao(regra.padrao, regra.tipoDeAlvo)
  return expressao.test(normalizarAlvo(consulta.alvo, consulta.tipoDeAlvo))
}

function calcularEspecificidadeDaRegra(regra: RegraDePermissao): number {
  const ehExato = !regra.padrao.includes('*') && !regra.padrao.includes('?')
  const literais = regra.padrao.replace(/[*?]/g, '').length
  const coringas = regra.padrao.length - literais
  const pontosExato = ehExato ? PESO_CORRESPONDENCIA_EXATA : 0
  const pontosFerramenta = regra.ferramenta !== '*' ? PESO_FERRAMENTA_ESPECIFICA : 0
  return pontosExato + pontosFerramenta + literais * PESO_CARACTERE_LITERAL - coringas
}

export function escolherRegraMaisEspecifica(
  regras: readonly RegraDePermissao[],
  consulta: ConsultaDePermissao,
): RegraDePermissao | undefined {
  let vencedora: RegraDePermissao | undefined
  let maiorEspecificidade = Number.NEGATIVE_INFINITY
  for (const regra of regras) {
    if (!regraCorrespondeAConsulta(regra, consulta)) {
      continue
    }
    const especificidade = calcularEspecificidadeDaRegra(regra)
    if (especificidade > maiorEspecificidade) {
      vencedora = regra
      maiorEspecificidade = especificidade
      continue
    }
    if (
      especificidade === maiorEspecificidade &&
      vencedora !== undefined &&
      PRIORIDADE_DE_SEGURANCA[regra.acao] > PRIORIDADE_DE_SEGURANCA[vencedora.acao]
    ) {
      vencedora = regra
    }
  }
  return vencedora
}
