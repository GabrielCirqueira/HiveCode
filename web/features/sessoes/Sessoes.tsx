import { EstadoDeCarregamento, EstadoDeErro, EstadoVazio, TituloDeSecao } from '@/shared/ui'
import { Button, Container, HStack, Input, NativeSelect, VStack } from '@chakra-ui/react'
import { useMemo, useState } from 'react'
import { LinhaDaSessao } from './components/LinhaDaSessao'
import { useExcluirSessao, useSessoes } from './hooks/useSessoes'
import type { FiltroDeSessoes } from './types'

const FILTRO_VAZIO: FiltroDeSessoes = {
  projeto: '',
  provedor: '',
  estado: '',
  desde: '',
  ate: '',
  texto: '',
}

export function Component() {
  const [filtro, setFiltro] = useState(FILTRO_VAZIO)
  const [confirmando, setConfirmando] = useState<string | null>(null)
  const consulta = useSessoes(filtro)
  const exclusao = useExcluirSessao()
  const itens = useMemo(
    () => consulta.data?.pages.flatMap((pagina) => pagina.itens) ?? [],
    [consulta.data]
  )
  const semFiltro = Object.values(filtro).every((valor) => valor === '')

  if (consulta.isLoading) {
    return <EstadoDeCarregamento />
  }
  if (consulta.isError) {
    return (
      <EstadoDeErro
        mensagem="Não foi possível carregar as sessões."
        aoTentarNovamente={() => consulta.refetch()}
      />
    )
  }

  return (
    <Container maxW="6xl" px="0">
      <VStack gap="6" align="stretch">
        <TituloDeSecao numero="01." titulo="Sessões" subtitulo="O que o CLI fez nesta conta." />
        <HStack wrap="wrap" gap="2">
          <Input
            placeholder="Título"
            value={filtro.texto}
            onChange={(evento) => setFiltro({ ...filtro, texto: evento.target.value })}
          />
          <Input
            placeholder="Projeto"
            value={filtro.projeto}
            onChange={(evento) => setFiltro({ ...filtro, projeto: evento.target.value })}
          />
          <Input
            placeholder="Provedor"
            value={filtro.provedor}
            onChange={(evento) => setFiltro({ ...filtro, provedor: evento.target.value })}
          />
          <NativeSelect.Root>
            <NativeSelect.Field
              value={filtro.estado}
              onChange={(evento) => setFiltro({ ...filtro, estado: evento.target.value })}
            >
              <option value="">Estado</option>
              <option value="ativa">Ativa</option>
              <option value="encerrada">Encerrada</option>
              <option value="relatada">Relatada</option>
            </NativeSelect.Field>
          </NativeSelect.Root>
          <Input
            type="date"
            value={filtro.desde}
            onChange={(evento) => setFiltro({ ...filtro, desde: evento.target.value })}
          />
          <Input
            type="date"
            value={filtro.ate}
            onChange={(evento) => setFiltro({ ...filtro, ate: evento.target.value })}
          />
        </HStack>
        {itens.length === 0 && semFiltro ? (
          <EstadoVazio
            titulo="Nenhuma sessão na web"
            descricao="Vincule o CLI e deixe a sincronização ligada. As conversas aparecem aqui."
            rotuloAcao="Vincular o CLI"
            destinoAcao="/app/dispositivos?vincular=1"
          />
        ) : null}
        {itens.length === 0 && !semFiltro ? (
          <EstadoVazio titulo="Nada com esses filtros" descricao="Os filtros se combinam." />
        ) : null}
        {itens.map((sessao) => (
          <LinhaDaSessao
            key={sessao.uuid}
            sessao={sessao}
            confirmando={confirmando === sessao.uuid}
            excluindo={exclusao.isPending}
            aoPedirExclusao={() => setConfirmando(sessao.uuid)}
            aoCancelar={() => setConfirmando(null)}
            aoConfirmar={() => {
              exclusao.mutate(sessao.uuid)
              setConfirmando(null)
            }}
          />
        ))}
        {consulta.hasNextPage ? (
          <Button onClick={() => consulta.fetchNextPage()} loading={consulta.isFetchingNextPage}>
            Carregar mais
          </Button>
        ) : null}
      </VStack>
    </Container>
  )
}
