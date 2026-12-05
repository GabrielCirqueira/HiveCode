import type { ModoDeAnimacoes } from '@hivecode/core'
import {
  type ConjuntoDeSpinner,
  calcularBrilhoDoTexto,
  escolherVerboRotativo,
  formatarBarraDePasso,
  formatarContadorDeAtividade,
  obterQuadroDoSpinner,
} from '@tui/animacao/quadrosDeAnimacao'
import { useQuadroDeAnimacao } from '@tui/animacao/useQuadroDeAnimacao'
import type { TemaDoHivecode } from '@tui/temas/TemaDoHivecode'
import { memo } from 'react'

export const Spinner = memo(function Spinner({
  ativo,
  modo,
  tema,
  conjunto = 'braille',
}: {
  readonly ativo: boolean
  readonly modo: ModoDeAnimacoes
  readonly tema: TemaDoHivecode
  readonly conjunto?: ConjuntoDeSpinner
}) {
  const quadro = useQuadroDeAnimacao(ativo, modo)
  const simbolo =
    modo === 'nenhuma' || !ativo
      ? tema.icones.carregando
      : obterQuadroDoSpinner(quadro, conjunto, tema.suportaUnicode)
  return <span fg={tema.paleta.melBrilho}>{simbolo}</span>
})

export const TextoComBrilho = memo(function TextoComBrilho({
  texto,
  ativo,
  modo,
  tema,
}: {
  readonly texto: string
  readonly ativo: boolean
  readonly modo: ModoDeAnimacoes
  readonly tema: TemaDoHivecode
}) {
  const quadro = useQuadroDeAnimacao(ativo, modo)
  const animado = ativo && modo !== 'nenhuma'
  const letras = calcularBrilhoDoTexto(texto, Math.max(0, quadro), animado)
  if (!animado) {
    return <span fg={tema.paleta.mel}>{texto}</span>
  }
  return (
    <>
      {letras.map((item) => (
        <span key={item.id} fg={item.destaque ? tema.paleta.melBrilho : tema.paleta.mel}>
          {item.caractere}
        </span>
      ))}
    </>
  )
})

export const VerboRotativo = memo(function VerboRotativo({
  ativo,
  modo,
  tema,
}: {
  readonly ativo: boolean
  readonly modo: ModoDeAnimacoes
  readonly tema: TemaDoHivecode
}) {
  const quadro = useQuadroDeAnimacao(ativo, modo)
  const passosPorTroca = modo === 'reduzidas' ? 12 : 36
  const indice = quadro >= 0 ? Math.floor(quadro / passosPorTroca) : 0
  const verbo = modo === 'nenhuma' ? 'Pensando' : escolherVerboRotativo(indice)
  return <TextoComBrilho texto={`${verbo}...`} ativo={ativo} modo={modo} tema={tema} />
})

export const ContadorDeAtividade = memo(function ContadorDeAtividade({
  iniciadaEmMs,
  tokens,
  ativo,
  modo,
  tema,
  agoraEmMs,
}: {
  readonly iniciadaEmMs: number
  readonly tokens: number
  readonly ativo: boolean
  readonly modo: ModoDeAnimacoes
  readonly tema: TemaDoHivecode
  readonly agoraEmMs?: number
}) {
  useQuadroDeAnimacao(ativo, modo)
  const segundos = Math.max(0, Math.floor(((agoraEmMs ?? Date.now()) - iniciadaEmMs) / 1_000))
  const texto = formatarContadorDeAtividade(
    segundos,
    tokens,
    tema.icones.separador,
    tema.suportaUnicode,
  )
  if (texto.length === 0) {
    return null
  }
  return <span fg={tema.paleta.textoSecundario}>{` ${tema.icones.separador} ${texto}`}</span>
})

export const BarraDePasso = memo(function BarraDePasso({
  passoAtual,
  limiteDePassos,
  tema,
}: {
  readonly passoAtual: number
  readonly limiteDePassos: number
  readonly tema: TemaDoHivecode
}) {
  const texto = formatarBarraDePasso(passoAtual, limiteDePassos, tema.suportaUnicode)
  if (texto.length === 0) {
    return null
  }
  return <span fg={tema.paleta.textoSecundario}>{` ${tema.icones.separador} ${texto}`}</span>
})
