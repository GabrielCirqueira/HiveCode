import { Box, Button, Code, HStack, Text } from '@chakra-ui/react'
import type { EventoDeSessao } from '../types'
import { TextoDaMensagem } from './TextoDaMensagem'

function texto(dados: Record<string, unknown>, chave: string): string {
  const valor = dados[chave]
  return typeof valor === 'string' ? valor : ''
}

function Diff({ diff }: { diff: string }) {
  const partes = diff.split('\n---\n')
  if (partes.length < 2) {
    return (
      <Box as="pre" whiteSpace="pre-wrap" fontSize="sm">
        {diff}
      </Box>
    )
  }
  return (
    <HStack align="start" gap="4" wrap="wrap">
      <Box as="pre" whiteSpace="pre-wrap" fontSize="sm" flex="1" color="red.600">
        {partes[0]}
      </Box>
      <Box as="pre" whiteSpace="pre-wrap" fontSize="sm" flex="1" color="green.700">
        {partes.slice(1).join('\n---\n')}
      </Box>
    </HStack>
  )
}

function corpo(evento: EventoDeSessao) {
  const dados = evento.dados
  switch (evento.tipo) {
    case 'mensagem_do_usuario':
    case 'resposta_do_assistente':
      return <TextoDaMensagem texto={texto(dados, 'texto')} />
    case 'ferramenta_iniciada':
    case 'ferramenta_concluida':
      return (
        <Box as="details">
          <Box as="summary">{texto(dados, 'nome')}</Box>
          <Code whiteSpace="pre-wrap">
            {JSON.stringify(dados.argumentos ?? dados.resultado ?? '')}
          </Code>
        </Box>
      )
    case 'comando_executado':
      return (
        <Box>
          <Text color={Number(dados.codigoDeSaida) === 0 ? 'green.700' : 'red.600'}>
            {texto(dados, 'comando')} · saída {String(dados.codigoDeSaida ?? '')}
          </Text>
          <Box as="pre" whiteSpace="pre-wrap" fontSize="sm">
            {texto(dados, 'saida')}
          </Box>
        </Box>
      )
    case 'arquivo_lido':
      return (
        <Box>
          <Text fontFamily="mono">{texto(dados, 'caminho')}</Text>
          <Box as="pre" whiteSpace="pre-wrap" fontSize="sm">
            {texto(dados, 'conteudo')}
          </Box>
        </Box>
      )
    case 'arquivo_alterado':
      return (
        <Box>
          <Text fontFamily="mono">{texto(dados, 'caminho')}</Text>
          <Diff diff={texto(dados, 'diff')} />
        </Box>
      )
    case 'provedor_trocado':
      return (
        <Text>
          {texto(dados, 'de')} → {texto(dados, 'para')} ({texto(dados, 'motivo')})
        </Text>
      )
    case 'erro_ocorrido':
      return <Text color="red.600">{texto(dados, 'mensagem')}</Text>
    case 'verificacao':
      return <Text>{texto(dados, 'resultado')}</Text>
    default:
      return <Code whiteSpace="pre-wrap">{JSON.stringify(dados)}</Code>
  }
}

export function EventoDaSessao({ evento }: { evento: EventoDeSessao }) {
  return (
    <Box id={`evento-${evento.sequencia}`} borderWidth="1px" borderRadius="md" p="3">
      <HStack justify="space-between" mb="2">
        <Text fontSize="sm" color="fg.muted">
          #{evento.sequencia} · {evento.tipo}
        </Text>
        <HStack>
          <Button
            size="xs"
            variant="ghost"
            onClick={() => {
              window.location.hash = String(evento.sequencia)
            }}
          >
            Link
          </Button>
          <Button
            size="xs"
            variant="ghost"
            onClick={() => {
              void navigator.clipboard.writeText(JSON.stringify(evento))
            }}
          >
            Copiar
          </Button>
        </HStack>
      </HStack>
      {corpo(evento)}
    </Box>
  )
}
