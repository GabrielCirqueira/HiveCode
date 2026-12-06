import { tokensHud } from '@/shared/tema/tokensHud'
import {
  BotaoCortado,
  CartaoTecnico,
  EstadoDeCarregamento,
  EstadoDeErro,
  EstadoVazio,
  EtiquetaDeStatus,
  TituloDeSecao,
} from '@/shared/ui'
import { tempoRelativo } from '@/shared/utils/formatarData'
import { Box, Button, Container, HStack, Heading, Input, Text, VStack } from '@chakra-ui/react'
import { Laptop, LogOut, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ModalDeVinculacao } from './components/ModalDeVinculacao'
import {
  useListarDispositivos,
  useRenomearDispositivo,
  useRevogarDispositivo,
  useRevogarTodosDispositivos,
} from './hooks/useDispositivos'
import { useGerarVinculacao } from './hooks/useGerarVinculacao'

export function Component() {
  const [searchParams, setSearchParams] = useSearchParams()
  const abrirInicial = searchParams.get('vincular') === '1'
  const [modalAberto, setModalAberto] = useState(abrirInicial)
  const [editandoUuid, setEditandoUuid] = useState<string | null>(null)
  const [novoNome, setNovoNome] = useState('')
  const [confirmandoUuid, setConfirmandoUuid] = useState<string | null>(null)
  const [confirmandoTodos, setConfirmandoTodos] = useState(false)

  const { data: dispositivos, isLoading, isError, refetch } = useListarDispositivos()
  const { mutate: gerarToken, data: tokenGerado, isPending: gerandoToken } = useGerarVinculacao()
  const { mutate: renomear, isPending: renomeando } = useRenomearDispositivo()
  const { mutate: revogar, isPending: revogando } = useRevogarDispositivo()
  const { mutate: revogarTodos, isPending: revogandoTodos } = useRevogarTodosDispositivos()

  function abrirModalVinculacao() {
    setModalAberto(true)
    gerarToken()
  }

  function fecharModalVinculacao() {
    setModalAberto(false)
    if (abrirInicial) {
      setSearchParams({})
    }
    refetch()
  }

  return (
    <Container maxW="6xl" px="0">
      <VStack gap="8" align="stretch">
        <HStack justify="space-between" wrap="wrap" gap="4">
          <Box flex="1" minW="260px">
            <TituloDeSecao
              numero="01."
              titulo="Dispositivos CLI"
              subtitulo="Controle quais máquinas podem sincronizar chaves e usar seu pool."
            />
          </Box>
          <HStack gap="2" wrap="wrap">
            {dispositivos && dispositivos.length > 0 ? (
              confirmandoTodos ? (
                <HStack gap="2">
                  <BotaoCortado
                    variante="perigo"
                    size="sm"
                    loading={revogandoTodos}
                    onClick={() => {
                      revogarTodos()
                      setConfirmandoTodos(false)
                    }}
                  >
                    Confirmar saída global
                  </BotaoCortado>
                  <Button
                    size="sm"
                    variant="ghost"
                    color={tokensHud.textoSecundario}
                    onClick={() => setConfirmandoTodos(false)}
                  >
                    Cancelar
                  </Button>
                </HStack>
              ) : (
                <BotaoCortado variante="perigo" size="sm" onClick={() => setConfirmandoTodos(true)}>
                  <LogOut size={14} />
                  Sair de todos os dispositivos
                </BotaoCortado>
              )
            ) : null}

            <BotaoCortado variante="primario" size="sm" onClick={abrirModalVinculacao}>
              <Plus size={14} />
              Vincular novo CLI
            </BotaoCortado>
          </HStack>
        </HStack>

        {isLoading ? <EstadoDeCarregamento linhas={3} /> : null}

        {isError ? (
          <EstadoDeErro
            mensagem="Não foi possível carregar os dispositivos vinculados."
            aoTentarNovamente={() => refetch()}
          />
        ) : null}

        {!isLoading && !isError && (!dispositivos || dispositivos.length === 0) ? (
          <EstadoVazio
            titulo="Nenhum dispositivo vinculado"
            descricao="Clique em Vincular novo CLI para gerar um token HIVE-XXXX-XXXX e execute hivecode login no terminal."
            rotuloAcao="Vincular primeiro CLI"
            aoAcionar={abrirModalVinculacao}
            icone={<Laptop size={32} />}
          />
        ) : null}

        {!isLoading && !isError && dispositivos && dispositivos.length > 0 ? (
          <VStack gap="4" align="stretch">
            {dispositivos.map((dispositivo) => {
              const editando = editandoUuid === dispositivo.uuid
              const confirmando = confirmandoUuid === dispositivo.uuid

              return (
                <CartaoTecnico key={dispositivo.uuid}>
                  <VStack align="stretch" gap="3">
                    <HStack justify="space-between" align="start" wrap="wrap" gap="3">
                      <VStack align="start" gap="1.5">
                        {editando ? (
                          <HStack gap="2">
                            <Input
                              size="sm"
                              value={novoNome}
                              onChange={(e) => setNovoNome(e.target.value)}
                              bg={tokensHud.superficieEntrada}
                              borderColor={tokensHud.bordaDestaque}
                              color={tokensHud.textoPrincipal}
                            />
                            <Button
                              size="sm"
                              borderRadius="0"
                              bg={tokensHud.destaque}
                              color={tokensHud.destaqueTextoSobreFundo}
                              loading={renomeando}
                              onClick={() => {
                                if (novoNome.trim().length >= 2) {
                                  renomear({ uuid: dispositivo.uuid, nome: novoNome.trim() })
                                  setEditandoUuid(null)
                                }
                              }}
                            >
                              Salvar
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              color={tokensHud.textoSecundario}
                              onClick={() => setEditandoUuid(null)}
                            >
                              Cancelar
                            </Button>
                          </HStack>
                        ) : (
                          <HStack gap="2.5" wrap="wrap">
                            <Heading
                              as="h3"
                              size="md"
                              fontFamily="heading"
                              color={tokensHud.textoPrincipal}
                            >
                              {dispositivo.nome}
                            </Heading>
                            <EtiquetaDeStatus variante="info">
                              {dispositivo.sistema}
                            </EtiquetaDeStatus>
                            <EtiquetaDeStatus
                              variante={dispositivo.desatualizado ? 'pago' : 'gratis'}
                            >
                              CLI v{dispositivo.versaoDoCli}
                              {dispositivo.desatualizado ? ' · desatualizado' : ''}
                            </EtiquetaDeStatus>
                            {dispositivo.inativoHaMaisDeSessentaDias ? (
                              <EtiquetaDeStatus variante="treina">
                                Inativo há mais de 60 dias
                              </EtiquetaDeStatus>
                            ) : null}
                          </HStack>
                        )}

                        <Text fontFamily="mono" fontSize="xs" color={tokensHud.textoSuave}>
                          Credencial {dispositivo.prefixoVisivel}… · Último acesso:{' '}
                          {dispositivo.ultimoAcessoEm
                            ? tempoRelativo(dispositivo.ultimoAcessoEm)
                            : 'nunca'}
                        </Text>
                      </VStack>

                      <HStack gap="2" wrap="wrap">
                        {!editando ? (
                          <Button
                            size="xs"
                            variant="ghost"
                            color={tokensHud.textoSecundario}
                            onClick={() => {
                              setEditandoUuid(dispositivo.uuid)
                              setNovoNome(dispositivo.nome)
                            }}
                          >
                            <Pencil size={13} />
                            Renomear
                          </Button>
                        ) : null}

                        {confirmando ? (
                          <HStack gap="1.5">
                            <Button
                              size="xs"
                              borderRadius="0"
                              bg={tokensHud.perigoBorda}
                              color={tokensHud.textoPrincipal}
                              loading={revogando}
                              onClick={() => {
                                revogar(dispositivo.uuid)
                                setConfirmandoUuid(null)
                              }}
                            >
                              Confirmar revogação
                            </Button>
                            <Button
                              size="xs"
                              variant="ghost"
                              color={tokensHud.textoSecundario}
                              onClick={() => setConfirmandoUuid(null)}
                            >
                              Cancelar
                            </Button>
                          </HStack>
                        ) : (
                          <Button
                            size="xs"
                            variant="ghost"
                            color={tokensHud.perigoTexto}
                            onClick={() => setConfirmandoUuid(dispositivo.uuid)}
                          >
                            <Trash2 size={13} />
                            Revogar
                          </Button>
                        )}
                      </HStack>
                    </HStack>
                  </VStack>
                </CartaoTecnico>
              )
            })}
          </VStack>
        ) : null}

        <ModalDeVinculacao
          aberto={modalAberto}
          dados={tokenGerado}
          carregando={gerandoToken}
          aoGerarOutro={() => gerarToken()}
          aoFechar={fecharModalVinculacao}
        />
      </VStack>
    </Container>
  )
}
