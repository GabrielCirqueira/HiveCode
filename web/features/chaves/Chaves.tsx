import { useProvedores } from '@/features/modelos/hooks/useProvedores'
import { tokensHud } from '@/shared/tema/tokensHud'
import {
  BotaoCortado,
  CartaoTecnico,
  EstadoDeCarregamento,
  EstadoDeErro,
  EstadoVazio,
  EtiquetaDeStatus,
  PainelHud,
  TituloDeSecao,
} from '@/shared/ui'
import { tempoRelativo } from '@/shared/utils/formatarData'
import { Box, Button, Container, HStack, Heading, SimpleGrid, Text, VStack } from '@chakra-ui/react'
import { KeyRound, Plus, RefreshCw, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ModalAdicionarChave } from './components/ModalAdicionarChave'
import { useListarChaves, useRemoverChave, useVerificarChave } from './hooks/useChaves'
import type { ChaveCofre, EstadoChave } from './types'

function obterSeloEstado(estado: EstadoChave) {
  if (estado === 'valida') {
    return { variante: 'gratis' as const, rotulo: 'Válida' }
  }
  if (estado === 'invalida') {
    return { variante: 'treina' as const, rotulo: 'Inválida' }
  }
  if (estado === 'sem_cota') {
    return { variante: 'pago' as const, rotulo: 'Sem cota' }
  }
  return { variante: 'info' as const, rotulo: 'Não verificada' }
}

export function Component() {
  const [searchParams, setSearchParams] = useSearchParams()
  const provedorDaUrl = searchParams.get('provedor') ?? undefined
  const [modalAberto, setModalAberto] = useState(Boolean(provedorDaUrl))
  const [slugModal, setSlugModal] = useState<string | undefined>(provedorDaUrl)
  const [confirmandoRemocao, setConfirmandoRemocao] = useState<string | null>(null)

  const {
    data: provedores,
    isLoading: carregandoCatalogo,
    isError: erroCatalogo,
    refetch: recarregarCatalogo,
  } = useProvedores()
  const {
    data: chaves,
    isLoading: carregandoChaves,
    isError: erroChaves,
    refetch: recarregarChaves,
  } = useListarChaves()
  const { mutate: remover, isPending: removendo } = useRemoverChave()
  const {
    mutate: verificar,
    isPending: verificando,
    variables: uuidVerificando,
  } = useVerificarChave()

  const mapaChaves = useMemo(() => {
    const mapa = new Map<string, ChaveCofre>()
    for (const chave of chaves ?? []) {
      mapa.set(chave.provedorSlug, chave)
    }
    return mapa
  }, [chaves])

  const totalCatalogo = provedores?.length ?? 0
  const totalConfigurados = chaves?.length ?? 0
  const percentual = totalCatalogo > 0 ? Math.round((totalConfigurados / totalCatalogo) * 100) : 0

  function abrirModalPara(slug?: string) {
    setSlugModal(slug)
    setModalAberto(true)
  }

  function fecharModal() {
    setModalAberto(false)
    setSlugModal(undefined)
    if (provedorDaUrl) {
      setSearchParams({})
    }
  }

  return (
    <Container maxW="6xl" px="0">
      <VStack gap="8" align="stretch">
        <HStack justify="space-between" wrap="wrap" gap="4">
          <Box flex="1" minW="260px">
            <TituloDeSecao
              numero="01."
              titulo="Cofre de Chaves"
              subtitulo="Traga as chaves geradas nas plataformas. Elas ficam cifradas no servidor e sincronizam automaticamente com o CLI."
            />
          </Box>
          <BotaoCortado variante="primario" size="sm" onClick={() => abrirModalPara()}>
            <Plus size={15} />
            Adicionar chave
          </BotaoCortado>
        </HStack>

        <PainelHud p="5">
          <VStack align="stretch" gap="3">
            <HStack justify="space-between" wrap="wrap" gap="2">
              <Text fontFamily="heading" fontSize="md" color={tokensHud.textoPrincipal}>
                {totalConfigurados} de {totalCatalogo} provedores configurados
              </Text>
              <Text fontFamily="mono" fontSize="xs" color={tokensHud.destaque}>
                {percentual}% DO CATÁLOGO
              </Text>
            </HStack>
            <Box w="full" h="6px" bg={tokensHud.superficieElevada} overflow="hidden">
              <Box h="full" w={`${percentual}%`} bg={tokensHud.destaque} />
            </Box>
          </VStack>
        </PainelHud>

        {carregandoCatalogo || carregandoChaves ? (
          <EstadoDeCarregamento linhas={6} colunas={2} />
        ) : null}

        {erroCatalogo || erroChaves ? (
          <EstadoDeErro
            mensagem="Não foi possível carregar suas chaves do cofre."
            aoTentarNovamente={() => {
              recarregarCatalogo()
              recarregarChaves()
            }}
          />
        ) : null}

        {!carregandoCatalogo &&
        !carregandoChaves &&
        !erroCatalogo &&
        !erroChaves &&
        totalConfigurados === 0 ? (
          <EstadoVazio
            titulo="Nenhuma chave no cofre ainda"
            descricao="Explore o catálogo de Modelos gratuitos sem cartão, gere sua primeira API key e clique em Já tenho a chave."
            rotuloAcao="Abrir catálogo de modelos"
            destinoAcao="/app/modelos"
            icone={<KeyRound size={32} />}
          />
        ) : null}

        {!carregandoCatalogo && !carregandoChaves && !erroCatalogo && !erroChaves && provedores ? (
          <SimpleGrid columns={{ base: 1, lg: 2 }} gap="4">
            {provedores.map((provedor) => {
              const chave = mapaChaves.get(provedor.slug)
              const selo = chave ? obterSeloEstado(chave.estado) : null
              const estaVerificando = verificando && uuidVerificando === chave?.uuid

              return (
                <CartaoTecnico key={provedor.slug}>
                  <VStack align="stretch" gap="3" h="full" justify="space-between">
                    <VStack align="stretch" gap="2">
                      <HStack justify="space-between" gap="2" wrap="wrap">
                        <Heading
                          as="h3"
                          size="sm"
                          fontFamily="heading"
                          textTransform="uppercase"
                          color={tokensHud.textoPrincipal}
                        >
                          {provedor.nome}
                        </Heading>
                        {selo ? (
                          <EtiquetaDeStatus variante={selo.variante}>
                            {selo.rotulo}
                          </EtiquetaDeStatus>
                        ) : (
                          <EtiquetaDeStatus variante="info">Não configurada</EtiquetaDeStatus>
                        )}
                      </HStack>

                      {chave ? (
                        <VStack align="start" gap="1">
                          <Text fontFamily="mono" fontSize="sm" color={tokensHud.destaque}>
                            {chave.mascara}
                          </Text>
                          <Text fontSize="xs" color={tokensHud.textoSuave}>
                            {chave.verificadaEm
                              ? `Verificada ${tempoRelativo(chave.verificadaEm)}`
                              : 'Ainda não verificada'}
                          </Text>
                          {chave.ultimaMensagemVerificacao ? (
                            <Text fontSize="xs" color={tokensHud.textoSecundario}>
                              {chave.ultimaMensagemVerificacao}
                            </Text>
                          ) : null}
                        </VStack>
                      ) : (
                        <Text fontSize="xs" color={tokensHud.textoSecundario}>
                          {provedor.limitesResumo}
                        </Text>
                      )}
                    </VStack>

                    <HStack
                      gap="2"
                      wrap="wrap"
                      pt="2"
                      borderTopWidth="1px"
                      borderColor={tokensHud.bordaFina}
                    >
                      {chave ? (
                        <>
                          <BotaoCortado
                            variante="fantasma"
                            size="xs"
                            loading={estaVerificando}
                            onClick={() => verificar(chave.uuid)}
                          >
                            <RefreshCw size={12} />
                            Verificar
                          </BotaoCortado>
                          <BotaoCortado
                            variante="fantasma"
                            size="xs"
                            onClick={() => abrirModalPara(provedor.slug)}
                          >
                            Substituir
                          </BotaoCortado>
                          {confirmandoRemocao === chave.uuid ? (
                            <HStack gap="1.5">
                              <Button
                                size="xs"
                                borderRadius="0"
                                bg={tokensHud.perigoBorda}
                                color={tokensHud.textoPrincipal}
                                loading={removendo}
                                onClick={() => {
                                  remover(chave.uuid)
                                  setConfirmandoRemocao(null)
                                }}
                              >
                                Confirmar
                              </Button>
                              <Button
                                size="xs"
                                variant="ghost"
                                color={tokensHud.textoSecundario}
                                onClick={() => setConfirmandoRemocao(null)}
                              >
                                Cancelar
                              </Button>
                            </HStack>
                          ) : (
                            <Button
                              size="xs"
                              variant="ghost"
                              color={tokensHud.perigoTexto}
                              onClick={() => setConfirmandoRemocao(chave.uuid)}
                            >
                              <Trash2 size={13} />
                              Remover
                            </Button>
                          )}
                        </>
                      ) : (
                        <BotaoCortado
                          variante="primario"
                          size="xs"
                          onClick={() => abrirModalPara(provedor.slug)}
                        >
                          <KeyRound size={12} />
                          Adicionar chave
                        </BotaoCortado>
                      )}
                    </HStack>
                  </VStack>
                </CartaoTecnico>
              )
            })}
          </SimpleGrid>
        ) : null}

        <ModalAdicionarChave
          key={slugModal ?? 'modal-padrao'}
          aberto={modalAberto}
          provedores={provedores ?? []}
          provedorInicialSlug={slugModal}
          aoFechar={fecharModal}
        />
      </VStack>
    </Container>
  )
}
