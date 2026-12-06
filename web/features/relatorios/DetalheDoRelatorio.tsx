import { EstadoDeCarregamento, EstadoDeErro, TituloDeSecao } from '@/shared/ui'
import { useAuthStore } from '@/stores'
import { Button, Container, HStack, Input, NativeSelect, Text, VStack } from '@chakra-ui/react'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { listarEventos, obterSessao } from '../sessoes/api'
import { EventoDaSessao } from '../sessoes/components/EventoDaSessao'
import { baixarPacote } from './api'
import { useAnotarRelatorio, useAtualizarRelatorio, useRelatorio } from './hooks/useRelatorios'

function baixarArquivo(conteudo: string, nome: string) {
  const url = URL.createObjectURL(new Blob([conteudo]))
  const link = document.createElement('a')
  link.href = url
  link.download = nome
  link.click()
  URL.revokeObjectURL(url)
}

export function Component() {
  const { uuid = '' } = useParams()
  const relatorio = useRelatorio(uuid)
  const autenticado = useAuthStore((atual) => atual.autenticado)
  const dados = relatorio.data
  const foco = dados?.eventoEmFoco ?? 0
  const eventos = useQuery({
    queryKey: ['relatorios', uuid, 'eventos', dados?.sessaoUuid, foco],
    queryFn: () => listarEventos(dados?.sessaoUuid ?? '', Math.max(-1, foco - 6), ''),
    enabled: autenticado && Boolean(dados?.sessaoUuid),
  })
  const sessao = useQuery({
    queryKey: ['relatorios', uuid, 'sessao', dados?.sessaoUuid],
    queryFn: () => obterSessao(dados?.sessaoUuid ?? ''),
    enabled: autenticado && Boolean(dados?.sessaoUuid),
  })
  const anotar = useAnotarRelatorio(uuid)
  const atualizar = useAtualizarRelatorio(uuid)
  const [texto, setTexto] = useState('')
  const [sequencia, setSequencia] = useState<number | null>(null)
  const [estado, setEstado] = useState('')
  const [causa, setCausa] = useState('')
  const [versao, setVersao] = useState('')
  const [selecionados, setSelecionados] = useState<number[]>([])

  if (relatorio.isLoading) {
    return <EstadoDeCarregamento />
  }
  if (relatorio.isError || !dados) {
    return <EstadoDeErro mensagem="Não foi possível abrir o relatório." />
  }

  const erro = dados.resumo.primeiroErro
  const provedor = dados.resumo.provedorNoErro
  const volta = (eventos.data?.itens ?? []).filter((item) => Math.abs(item.sequencia - foco) <= 5)

  return (
    <Container maxW="6xl" py="8">
      <HStack align="start" gap="6" wrap="wrap">
        <VStack align="stretch" flex="1" gap="4">
          <TituloDeSecao numero="01." titulo={dados.titulo} />
          <Text>{dados.nota ?? 'Sem nota do usuário.'}</Text>
          <Text color="red.600">
            {erro ? `#${erro.sequencia} ${erro.mensagem}` : 'Sem erro registrado.'}
          </Text>
          <Text>
            {provedor
              ? `${provedor.de} → ${provedor.para} (${provedor.motivo})`
              : 'Sem troca de provedor.'}
          </Text>
          <Text fontSize="sm">{JSON.stringify(sessao.data?.ambiente ?? {})}</Text>
          {volta.map((evento) => (
            <VStack key={evento.sequencia} align="stretch">
              <EventoDaSessao evento={evento} />
              <HStack>
                <Button size="xs" onClick={() => setSequencia(evento.sequencia)}>
                  Anotar este evento
                </Button>
                <Button
                  size="xs"
                  variant={selecionados.includes(evento.sequencia) ? 'solid' : 'outline'}
                  onClick={() =>
                    setSelecionados((atual) =>
                      atual.includes(evento.sequencia)
                        ? atual.filter((item) => item !== evento.sequencia)
                        : [...atual, evento.sequencia]
                    )
                  }
                >
                  Incluir no pacote
                </Button>
              </HStack>
            </VStack>
          ))}
          <HStack>
            <Text asChild>
              <Link to={`/app/sessoes/${dados.sessaoUuid}`}>Sessão completa</Link>
            </Text>
            <Button
              size="sm"
              onClick={() => {
                void navigator.clipboard.writeText(
                  `${window.location.origin}/app/relatorios/${dados.uuid}`
                )
              }}
            >
              Copiar link
            </Button>
            <Button
              size="sm"
              onClick={() => {
                void baixarPacote(uuid, 'markdown', selecionados).then((conteudo) =>
                  navigator.clipboard.writeText(conteudo)
                )
              }}
            >
              Copiar prompt
            </Button>
            <Button
              size="sm"
              onClick={() => {
                void baixarPacote(uuid, 'markdown', selecionados).then((conteudo) =>
                  baixarArquivo(conteudo, 'relatorio.md')
                )
              }}
            >
              Baixar Markdown
            </Button>
            <Button
              size="sm"
              onClick={() => {
                void baixarPacote(uuid, 'json', selecionados).then((conteudo) =>
                  baixarArquivo(conteudo, 'relatorio.json')
                )
              }}
            >
              Baixar JSON
            </Button>
          </HStack>
        </VStack>
        <VStack align="stretch" minW="280px" gap="3">
          <Text fontWeight="semibold">Anotações {`#${sequencia ?? dados.eventoEmFoco ?? ''}`}</Text>
          {dados.anotacoes.map((item) => (
            <Text key={item.uuid} fontSize="sm">
              {item.sequenciaDoEvento !== null ? `#${item.sequenciaDoEvento} ` : ''}
              {item.texto}
            </Text>
          ))}
          <Input
            value={texto}
            onChange={(evento) => setTexto(evento.target.value)}
            placeholder="Nota"
          />
          <Button
            size="sm"
            onClick={() => {
              anotar.mutate({ texto, sequencia: sequencia ?? dados.eventoEmFoco })
              setTexto('')
            }}
          >
            Salvar anotação
          </Button>
          <NativeSelect.Root>
            <NativeSelect.Field
              value={estado || dados.estado}
              onChange={(evento) => setEstado(evento.target.value)}
            >
              <option value="novo">Novo</option>
              <option value="em_analise">Em análise</option>
              <option value="corrigido">Corrigido</option>
              <option value="descartado">Descartado</option>
            </NativeSelect.Field>
          </NativeSelect.Root>
          <NativeSelect.Root>
            <NativeSelect.Field
              value={causa || dados.causa || ''}
              onChange={(evento) => setCausa(evento.target.value)}
            >
              <option value="">Causa</option>
              <option value="modelo">Modelo</option>
              <option value="provedor">Provedor</option>
              <option value="ferramenta">Ferramenta</option>
              <option value="prompt">Prompt</option>
              <option value="bug_do_cli">Bug do CLI</option>
              <option value="ambiente">Ambiente</option>
              <option value="outra">Outra</option>
            </NativeSelect.Field>
          </NativeSelect.Root>
          <Button
            size="sm"
            onClick={() =>
              atualizar.mutate({
                estado: estado || dados.estado,
                causa: causa || dados.causa || '',
              })
            }
          >
            Salvar estado
          </Button>
          <Input
            value={versao}
            onChange={(evento) => setVersao(evento.target.value)}
            placeholder="Corrigido na versão"
          />
          <Button
            size="sm"
            onClick={() =>
              atualizar.mutate({
                estado: 'corrigido',
                causa: causa || dados.causa || '',
                versao,
              })
            }
          >
            Marcar corrigido
          </Button>
        </VStack>
      </HStack>
    </Container>
  )
}
