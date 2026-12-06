import { tokensHud } from '@/shared/tema/tokensHud'
import {
  BotaoCortado,
  CartaoTecnico,
  EstadoDeCarregamento,
  EstadoDeErro,
  EtiquetaDeStatus,
  PainelHud,
  TituloDeSecao,
} from '@/shared/ui'
import {
  Box,
  Button,
  Container,
  HStack,
  Heading,
  IconButton,
  Switch,
  Text,
  VStack,
} from '@chakra-ui/react'
import {
  ArrowDown,
  ArrowUp,
  GripVertical,
  KeyRound,
  Save,
  ShieldAlert,
  Sparkles,
} from 'lucide-react'
import { useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { useAtualizarPool, useObterPool } from './hooks/usePool'
import type { ItemDoPool } from './types'

function reindexar(lista: ItemDoPool[]): ItemDoPool[] {
  return lista.map((item, indice) => ({ ...item, ordem: indice + 1 }))
}

export function Component() {
  const { data, isLoading, isError, refetch } = useObterPool()
  const [rascunho, setRascunho] = useState<ItemDoPool[] | null>(null)
  const [arrastandoSlug, setArrastandoSlug] = useState<string | null>(null)
  const [confirmacaoPrivacidadeSlug, setConfirmacaoPrivacidadeSlug] = useState<string | null>(null)

  const { mutate: salvarPool, isPending: salvando } = useAtualizarPool(() => {
    setRascunho(null)
  })

  const itens = rascunho ?? data?.itens ?? []
  const alterado = rascunho !== null
  const prontos = itens.filter((i) => i.temChave && i.ligado).length
  const totalComChave = itens.filter((i) => i.temChave).length

  function atualizarLista(transformar: (atual: ItemDoPool[]) => ItemDoPool[]) {
    setRascunho((anterior) => reindexar(transformar(anterior ?? data?.itens ?? [])))
  }

  function mover(indice: number, delta: number) {
    atualizarLista((lista) => {
      const destino = indice + delta
      if (destino < 0 || destino >= lista.length) {
        return lista
      }
      const copia = [...lista]
      const [movido] = copia.splice(indice, 1)
      if (!movido) {
        return lista
      }
      copia.splice(destino, 0, movido)
      return copia
    })
  }

  function moverPorSlug(origemSlug: string, destinoSlug: string) {
    if (origemSlug === destinoSlug) {
      return
    }
    atualizarLista((lista) => {
      const origemIdx = lista.findIndex((i) => i.provedorSlug === origemSlug)
      const destinoIdx = lista.findIndex((i) => i.provedorSlug === destinoSlug)
      if (origemIdx === -1 || destinoIdx === -1) {
        return lista
      }
      const copia = [...lista]
      const [movido] = copia.splice(origemIdx, 1)
      if (!movido) {
        return lista
      }
      copia.splice(destinoIdx, 0, movido)
      return copia
    })
  }

  function ordenarPorPoder() {
    atualizarLista((lista) =>
      [...lista].sort((a, b) => {
        if (a.temChave !== b.temChave) {
          return a.temChave ? -1 : 1
        }
        if (a.qualidadeParaCodigo !== b.qualidadeParaCodigo) {
          return a.qualidadeParaCodigo - b.qualidadeParaCodigo
        }
        return a.provedorNome.localeCompare(b.provedorNome)
      })
    )
  }

  function alternarLigado(item: ItemDoPool, novoValor: boolean) {
    if (!item.temChave) {
      return
    }
    if (
      novoValor &&
      item.podeTreinar &&
      !item.privacidadeConfirmada &&
      !item.confirmarPrivacidade
    ) {
      setConfirmacaoPrivacidadeSlug(item.provedorSlug)
      return
    }
    atualizarLista((lista) =>
      lista.map((i) => (i.provedorSlug === item.provedorSlug ? { ...i, ligado: novoValor } : i))
    )
  }

  function confirmarPrivacidadeELigar(slug: string) {
    atualizarLista((lista) =>
      lista.map((i) =>
        i.provedorSlug === slug ? { ...i, ligado: true, confirmarPrivacidade: true } : i
      )
    )
    setConfirmacaoPrivacidadeSlug(null)
  }

  function enviarAlteracoes() {
    salvarPool({
      itens: itens.map((item, idx) => ({
        provedorSlug: item.provedorSlug,
        modelo: item.modelo,
        ordem: idx + 1,
        ligado: item.ligado,
        papeis: item.papeis,
        confirmarPrivacidade: Boolean(item.confirmarPrivacidade || item.privacidadeConfirmada),
      })),
    })
  }

  return (
    <Container maxW="6xl" px="0">
      <VStack gap="8" align="stretch">
        <HStack justify="space-between" wrap="wrap" gap="4">
          <Box flex="1" minW="260px">
            <TituloDeSecao
              numero="02."
              titulo="Meu Pool de Provedores"
              subtitulo="Defina a ordem de prioridade e quais provedores o CLI deve tentar primeiro."
            />
          </Box>
          <HStack gap="3" wrap="wrap">
            <BotaoCortado variante="fantasma" size="sm" onClick={ordenarPorPoder}>
              <Sparkles size={14} />
              Ordenar por poder
            </BotaoCortado>
            <BotaoCortado
              variante="primario"
              size="sm"
              loading={salvando}
              disabled={!alterado}
              onClick={enviarAlteracoes}
            >
              <Save size={14} />
              Salvar ordem do pool
            </BotaoCortado>
          </HStack>
        </HStack>

        <PainelHud>
          <HStack justify="space-between" wrap="wrap" gap="4">
            <HStack gap="6" wrap="wrap">
              <Box>
                <Text fontFamily="mono" fontSize="xs" color={tokensHud.textoSecundario}>
                  PROVEDORES PRONTOS NO CLI
                </Text>
                <Heading size="xl" fontFamily="heading" color="hivecode.400">
                  {prontos}{' '}
                  <Text as="span" fontSize="md" color={tokensHud.textoSecundario}>
                    de {totalComChave} com chave
                  </Text>
                </Heading>
              </Box>
              <Box>
                <Text fontFamily="mono" fontSize="xs" color={tokensHud.textoSecundario}>
                  REGRA DE PRIVACIDADE
                </Text>
                <Text fontSize="sm" color={tokensHud.textoSecundario}>
                  Provedores que podem treinar com seus dados vêm desligados e exigem confirmação
                  explícita.
                </Text>
              </Box>
            </HStack>
            {totalComChave === 0 ? (
              <RouterLink to="/app/chaves">
                <BotaoCortado variante="fantasma" size="sm">
                  <KeyRound size={14} />
                  Cadastrar chaves
                </BotaoCortado>
              </RouterLink>
            ) : null}
          </HStack>
        </PainelHud>

        {isLoading ? <EstadoDeCarregamento linhas={4} /> : null}

        {isError ? (
          <EstadoDeErro
            mensagem="Não foi possível carregar as preferências do seu pool."
            aoTentarNovamente={() => refetch()}
          />
        ) : null}

        {!isLoading && !isError ? (
          <VStack gap="3" align="stretch">
            {itens.map((item, indice) => {
              const aguardandoConfirmacao = confirmacaoPrivacidadeSlug === item.provedorSlug
              return (
                <Box
                  key={item.provedorSlug}
                  draggable
                  onDragStart={() => setArrastandoSlug(item.provedorSlug)}
                  onDragOver={(evento) => evento.preventDefault()}
                  onDrop={() => {
                    if (arrastandoSlug) {
                      moverPorSlug(arrastandoSlug, item.provedorSlug)
                    }
                    setArrastandoSlug(null)
                  }}
                  onDragEnd={() => setArrastandoSlug(null)}
                  opacity={arrastandoSlug === item.provedorSlug ? 0.6 : 1}
                >
                  <CartaoTecnico
                    borderColor={
                      aguardandoConfirmacao
                        ? tokensHud.alertaBorda
                        : item.temChave && item.ligado
                          ? tokensHud.bordaAtiva
                          : tokensHud.bordaFina
                    }
                  >
                    <VStack gap="3" align="stretch">
                      <HStack justify="space-between" wrap="wrap" gap="4">
                        <HStack gap="3" align="center" flex="1" minW="260px">
                          <Box color={tokensHud.textoSecundario} cursor="grab" aria-hidden="true">
                            <GripVertical size={18} />
                          </Box>
                          <Text
                            fontFamily="mono"
                            fontWeight="bold"
                            fontSize="sm"
                            color="hivecode.400"
                            minW="32px"
                          >
                            #{indice + 1}
                          </Text>
                          <VStack align="start" gap="1">
                            <HStack gap="2" wrap="wrap">
                              <Heading size="sm" fontFamily="heading">
                                {item.provedorNome}
                              </Heading>
                              <EtiquetaDeStatus variante={item.temChave ? 'gratis' : 'info'}>
                                {item.temChave ? 'Chave ativa' : 'Sem chave'}
                              </EtiquetaDeStatus>
                              <EtiquetaDeStatus variante="rapido">
                                Poder Q{item.qualidadeParaCodigo}
                              </EtiquetaDeStatus>
                              {item.podeTreinar ? (
                                <EtiquetaDeStatus variante="treina">
                                  Pode treinar dados
                                </EtiquetaDeStatus>
                              ) : (
                                <EtiquetaDeStatus variante="gratis">Não treina</EtiquetaDeStatus>
                              )}
                            </HStack>
                            <Text fontFamily="mono" fontSize="xs" color={tokensHud.textoSecundario}>
                              Modelo padrão: {item.modelo}
                            </Text>
                          </VStack>
                        </HStack>

                        <HStack gap="3">
                          <HStack gap="1">
                            <IconButton
                              aria-label={`Subir ${item.provedorNome}`}
                              size="xs"
                              variant="outline"
                              disabled={indice === 0}
                              onClick={() => mover(indice, -1)}
                            >
                              <ArrowUp size={14} />
                            </IconButton>
                            <IconButton
                              aria-label={`Descer ${item.provedorNome}`}
                              size="xs"
                              variant="outline"
                              disabled={indice === itens.length - 1}
                              onClick={() => mover(indice, 1)}
                            >
                              <ArrowDown size={14} />
                            </IconButton>
                          </HStack>

                          <Switch.Root
                            checked={item.ligado}
                            disabled={!item.temChave}
                            colorPalette="hivecode"
                            onCheckedChange={(detalhe) => alternarLigado(item, detalhe.checked)}
                          >
                            <Switch.HiddenInput />
                            <Switch.Control>
                              <Switch.Thumb />
                            </Switch.Control>
                            <Switch.Label fontFamily="mono" fontSize="xs">
                              {item.ligado ? 'LIGADO' : 'DESLIGADO'}
                            </Switch.Label>
                          </Switch.Root>
                        </HStack>
                      </HStack>

                      {aguardandoConfirmacao ? (
                        <Box
                          p="3"
                          bg={tokensHud.alertaFundo}
                          borderWidth="1px"
                          borderColor={tokensHud.alertaBorda}
                          borderRadius="0"
                        >
                          <HStack justify="space-between" wrap="wrap" gap="3">
                            <HStack gap="2" flex="1" minW="240px" color={tokensHud.alertaTexto}>
                              <ShieldAlert size={16} />
                              <Text fontSize="xs">
                                Na camada gratuita, {item.provedorNome} pode usar seus prompts para
                                aprimorar modelos. Deseja confirmar e ligar este provedor no seu
                                pool?
                              </Text>
                            </HStack>
                            <HStack gap="2">
                              <BotaoCortado
                                variante="primario"
                                size="xs"
                                onClick={() => confirmarPrivacidadeELigar(item.provedorSlug)}
                              >
                                Confirmar e ligar
                              </BotaoCortado>
                              <Button
                                size="xs"
                                variant="ghost"
                                onClick={() => setConfirmacaoPrivacidadeSlug(null)}
                              >
                                Cancelar
                              </Button>
                            </HStack>
                          </HStack>
                        </Box>
                      ) : null}
                    </VStack>
                  </CartaoTecnico>
                </Box>
              )
            })}
          </VStack>
        ) : null}
      </VStack>
    </Container>
  )
}
