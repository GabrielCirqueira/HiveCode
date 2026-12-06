import { EstadoDeCarregamento, EstadoDeErro, EstadoVazio, TituloDeSecao } from '@/shared/ui'
import { Container, HStack, NativeSelect, Text, VStack } from '@chakra-ui/react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useRelatorios } from './hooks/useRelatorios'

export function Component() {
  const [estado, setEstado] = useState('')
  const [causa, setCausa] = useState('')
  const consulta = useRelatorios(estado, causa)
  const abertos = (consulta.data ?? []).filter(
    (item) => item.estado === 'novo' || item.estado === 'em_analise'
  ).length

  if (consulta.isLoading) {
    return <EstadoDeCarregamento />
  }
  if (consulta.isError) {
    return <EstadoDeErro mensagem="Não foi possível carregar os relatórios." />
  }

  return (
    <Container maxW="6xl" px="0">
      <VStack gap="6" align="stretch">
        <TituloDeSecao numero="01." titulo="Relatórios de Erro" subtitulo={`${abertos} abertos`} />
        <HStack>
          <NativeSelect.Root>
            <NativeSelect.Field
              value={estado}
              onChange={(evento) => setEstado(evento.target.value)}
            >
              <option value="">Estado</option>
              <option value="novo">Novo</option>
              <option value="em_analise">Em análise</option>
              <option value="corrigido">Corrigido</option>
              <option value="descartado">Descartado</option>
            </NativeSelect.Field>
          </NativeSelect.Root>
          <NativeSelect.Root>
            <NativeSelect.Field value={causa} onChange={(evento) => setCausa(evento.target.value)}>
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
        </HStack>
        {(consulta.data ?? []).length === 0 ? (
          <EstadoVazio
            titulo="Nenhum relatório recebido"
            descricao="Relatórios enviados pelo CLI com diagnóstico aparecerão nesta seção."
          />
        ) : (
          (consulta.data ?? []).map((item) => (
            <HStack
              key={item.uuid}
              borderWidth="1px"
              borderRadius="md"
              p="4"
              justify="space-between"
            >
              <Text asChild fontWeight="semibold">
                <Link to={`/app/relatorios/${item.uuid}`}>{item.titulo}</Link>
              </Text>
              <Text fontSize="sm">
                {item.estado}
                {item.causa ? ` · ${item.causa}` : ''}
              </Text>
            </HStack>
          ))
        )}
      </VStack>
    </Container>
  )
}
