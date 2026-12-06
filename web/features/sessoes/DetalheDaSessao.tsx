import {
  EstadoDeCarregamento,
  EstadoDeErro,
  EstadoVazio,
  EtiquetaDeStatus,
  TituloDeSecao,
} from '@/shared/ui'
import { Button, Container, HStack, Text, VStack } from '@chakra-ui/react'
import { useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { EventoDaSessao } from './components/EventoDaSessao'
import { useDetalheDaSessao, useEventosDaSessao } from './hooks/useDetalheDaSessao'
import { useFluxoDaSessao } from './hooks/useFluxoDaSessao'

const CHIPS = [
  'mensagem_do_usuario',
  'resposta_do_assistente',
  'comando_executado',
  'arquivo_alterado',
  'erro_ocorrido',
  'verificacao',
]

function ancoraInicial(): number {
  const numero = Number(window.location.hash.replace('#', ''))
  return Number.isInteger(numero) && numero > 0 ? numero - 1 : -1
}

export function Component() {
  const { uuid = '' } = useParams()
  const [chips, setChips] = useState<string[]>([])
  const [inicio, setInicio] = useState(0)
  const detalhe = useDetalheDaSessao(uuid)
  const eventos = useEventosDaSessao(uuid, chips.join(','), ancoraInicial())
  const itens = useMemo(
    () => eventos.data?.pages.flatMap((pagina) => pagina.itens) ?? [],
    [eventos.data]
  )
  const visiveis = itens.slice(inicio, inicio + 40)
  const ultima = itens.at(-1)?.sequencia
  const fluxo = useFluxoDaSessao(uuid, detalhe.data?.sessao.estado === 'ativa', ultima)
  const sessao = detalhe.data?.sessao
  const ambiente = detalhe.data?.ambiente

  if (detalhe.isLoading) {
    return <EstadoDeCarregamento />
  }
  if (detalhe.isError || !sessao) {
    return <EstadoDeErro mensagem="Não foi possível abrir a sessão." />
  }

  function alternar(tipo: string) {
    setChips((atual) =>
      atual.includes(tipo) ? atual.filter((item) => item !== tipo) : [...atual, tipo]
    )
    setInicio(0)
  }

  function proximoErro() {
    const atual = Number(window.location.hash.replace('#', '')) || -1
    const alvo = itens.find((item) => item.tipo === 'erro_ocorrido' && item.sequencia > atual)
    if (!alvo) {
      void eventos.fetchNextPage()
      return
    }
    const indice = itens.indexOf(alvo)
    setInicio(Math.max(0, indice - 2))
    window.location.hash = String(alvo.sequencia)
  }

  return (
    <Container maxW="5xl" py="8">
      <VStack align="stretch" gap="4">
        <TituloDeSecao numero="01." titulo={sessao.titulo} />
        <HStack>
          <Text>
            {sessao.provedores.join(', ') || 'sem modelo'} · {sessao.duracaoSegundos}s ·{' '}
            {sessao.tokens} tokens
          </Text>
          {fluxo.aoVivo || sessao.aoVivo ? (
            <EtiquetaDeStatus variante="rapido">ao vivo</EtiquetaDeStatus>
          ) : null}
        </HStack>
        {ambiente ? (
          <Text fontSize="sm" color="fg.muted">
            {JSON.stringify(ambiente)}
          </Text>
        ) : null}
        <HStack wrap="wrap">
          {CHIPS.map((tipo) => (
            <Button
              key={tipo}
              size="xs"
              variant={chips.includes(tipo) ? 'solid' : 'outline'}
              onClick={() => alternar(tipo)}
            >
              {tipo}
            </Button>
          ))}
          <Button size="xs" onClick={() => alternar('erro_ocorrido')}>
            só erros
          </Button>
          <Button size="xs" onClick={proximoErro}>
            próximo erro
          </Button>
        </HStack>
        {visiveis.length === 0 ? (
          <EstadoVazio
            titulo="Nenhum evento nesta janela"
            descricao="A sessão ainda não tem registros."
          />
        ) : (
          visiveis.map((evento) => <EventoDaSessao key={evento.sequencia} evento={evento} />)
        )}
        {fluxo.extras
          .filter((evento) => !itens.some((item) => item.sequencia === evento.sequencia))
          .map((evento) => (
            <EventoDaSessao key={`vivo-${evento.sequencia}`} evento={evento} />
          ))}
        <HStack>
          <Button
            size="sm"
            disabled={inicio === 0}
            onClick={() => setInicio((n) => Math.max(0, n - 40))}
          >
            Anteriores
          </Button>
          <Button
            size="sm"
            onClick={() => {
              const proximo = inicio + 40
              if (proximo < itens.length) {
                setInicio(proximo)
                return
              }
              void eventos.fetchNextPage()
            }}
          >
            Mais eventos
          </Button>
        </HStack>
      </VStack>
    </Container>
  )
}
