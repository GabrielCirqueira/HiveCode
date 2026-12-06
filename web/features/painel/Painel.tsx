import { api } from '@/config/api'
import { tokensHud } from '@/shared/tema/tokensHud'
import type { RespostaApi } from '@/shared/types/api'
import { BotaoCortado, CartaoTecnico, EtiquetaDeStatus } from '@/shared/ui'
import { useAuthStore } from '@/stores'
import { Box, Flex, HStack, Heading, SimpleGrid, Text, VStack } from '@chakra-ui/react'
import { useQuery } from '@tanstack/react-query'
import { Cpu, KeyRound, Laptop, Layers } from 'lucide-react'
import { Link } from 'react-router-dom'

type Painel = {
  dispositivos: { total: number; online: number }
  chaves: { total: number; validas: number; alertas: number }
  sessoesRecentes: { uuid: string; titulo: string; estado: string; aoVivo: boolean }[]
  relatoriosAbertos: number
  checklist: { id: string; rotulo: string; destino: string; feito: boolean }[]
  semana: { provedor: string; pedidos: number; trocas: number; limite: number; tokens: number }[]
  emEspera: { provedor: string }[]
}

const ATALHOS = [
  {
    titulo: 'Modelos',
    descricao: 'Catálogo de provedores para montar o pool.',
    destino: '/app/modelos',
    icone: Cpu,
  },
  {
    titulo: 'Chaves',
    descricao: 'Cofre das API keys que o CLI sincroniza.',
    destino: '/app/chaves',
    icone: KeyRound,
  },
  {
    titulo: 'Meu pool',
    descricao: 'Ordem e liga/desliga dos provedores.',
    destino: '/app/pool',
    icone: Layers,
  },
  {
    titulo: 'CLI',
    descricao: 'Instalação e vinculação do terminal.',
    destino: '/app/cli',
    icone: Laptop,
  },
] as const

function usePainel() {
  const autenticado = useAuthStore((estado) => estado.autenticado)
  return useQuery({
    queryKey: ['painel'],
    queryFn: async () => {
      const { data } = await api.get<RespostaApi<Painel>>('/api/v1/painel')
      return data.data
    },
    enabled: autenticado,
  })
}

export function Component() {
  const usuario = useAuthStore((estado) => estado.usuario)
  const painel = usePainel()
  const dados = painel.data
  const maior = Math.max(1, ...(dados?.semana.map((item) => item.pedidos) ?? [1]))

  return (
    <VStack gap="6" align="stretch">
      <Flex justify="space-between" align={{ base: 'start', md: 'end' }} gap="4" wrap="wrap">
        <Box borderLeftWidth="3px" borderColor={tokensHud.destaque} pl="4">
          <Text fontFamily="mono" fontSize="xs" letterSpacing="wider" color={tokensHud.destaque}>
            SUA CONTA
          </Text>
          <Heading
            as="h1"
            size="xl"
            fontFamily="heading"
            textTransform="uppercase"
            letterSpacing="wide"
            color={tokensHud.textoPrincipal}
          >
            {usuario?.nome || 'Painel'}
          </Heading>
          <Text fontSize="sm" color={tokensHud.textoSecundario}>
            {usuario?.email || 'Gerencie chaves, pool, dispositivos e sessões.'}
          </Text>
        </Box>
        <EtiquetaDeStatus variante="rapido">dashboard</EtiquetaDeStatus>
      </Flex>

      {dados && dados.checklist.length > 0 ? (
        <CartaoTecnico interativo={false}>
          <VStack align="stretch" gap="2">
            <Text fontFamily="mono" fontSize="xs" color={tokensHud.destaque}>
              COMEÇO GUIADO
            </Text>
            {dados.checklist.map((item) => (
              <Text
                key={item.id}
                asChild
                color={item.feito ? tokensHud.textoSuave : tokensHud.textoPrincipal}
              >
                <Link to={item.destino}>
                  {item.feito ? '✓' : '○'} {item.rotulo}
                </Link>
              </Text>
            ))}
          </VStack>
        </CartaoTecnico>
      ) : null}

      {dados ? (
        <SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} gap="3">
          <CartaoTecnico interativo={false}>
            <Text fontFamily="mono" fontSize="xs" color={tokensHud.textoSuave}>
              DISPOSITIVOS
            </Text>
            <Text fontSize="2xl" fontFamily="heading" color={tokensHud.textoPrincipal}>
              {dados.dispositivos.online}/{dados.dispositivos.total}
            </Text>
            <Text fontSize="sm" color={tokensHud.textoSecundario}>
              online
            </Text>
          </CartaoTecnico>
          <CartaoTecnico interativo={false}>
            <Text fontFamily="mono" fontSize="xs" color={tokensHud.textoSuave}>
              CHAVES VÁLIDAS
            </Text>
            <Text fontSize="2xl" fontFamily="heading" color={tokensHud.textoPrincipal}>
              {dados.chaves.validas}/{dados.chaves.total}
            </Text>
            <Text fontSize="sm" color={tokensHud.textoSecundario}>
              {dados.chaves.alertas} alertas
            </Text>
          </CartaoTecnico>
          <CartaoTecnico interativo={false}>
            <Text fontFamily="mono" fontSize="xs" color={tokensHud.textoSuave}>
              RELATÓRIOS
            </Text>
            <Text fontSize="2xl" fontFamily="heading" color={tokensHud.textoPrincipal}>
              {dados.relatoriosAbertos}
            </Text>
            <Text fontSize="sm" color={tokensHud.textoSecundario}>
              abertos
            </Text>
          </CartaoTecnico>
          <CartaoTecnico interativo={false}>
            <Text fontFamily="mono" fontSize="xs" color={tokensHud.textoSuave}>
              EM ESPERA
            </Text>
            <Text fontSize="md" fontFamily="heading" color={tokensHud.textoPrincipal}>
              {dados.emEspera.map((item) => item.provedor).join(', ') || 'nenhum'}
            </Text>
          </CartaoTecnico>
        </SimpleGrid>
      ) : null}

      {dados ? (
        <SimpleGrid columns={{ base: 1, lg: 2 }} gap="4">
          <CartaoTecnico interativo={false}>
            <VStack align="stretch" gap="3">
              <Text fontFamily="mono" fontSize="xs" color={tokensHud.destaque}>
                SEMANA POR PROVEDOR
              </Text>
              {dados.semana.length === 0 ? (
                <Text fontSize="sm" color={tokensHud.textoSecundario}>
                  Ainda não há pedidos nesta semana.
                </Text>
              ) : (
                dados.semana.map((item) => (
                  <Box key={item.provedor}>
                    <Text fontSize="sm" color={tokensHud.textoSecundario}>
                      {item.provedor}: {item.pedidos} pedidos · {item.trocas} trocas · {item.limite}{' '}
                      limites
                    </Text>
                    <Box h="2" mt="1" bg={tokensHud.superficieElevada}>
                      <Box
                        h="2"
                        bg={tokensHud.destaque}
                        width={`${Math.round((item.pedidos / maior) * 100)}%`}
                      />
                    </Box>
                  </Box>
                ))
              )}
            </VStack>
          </CartaoTecnico>
          <CartaoTecnico interativo={false}>
            <VStack align="stretch" gap="2">
              <Text fontFamily="mono" fontSize="xs" color={tokensHud.destaque}>
                SESSÕES RECENTES
              </Text>
              {dados.sessoesRecentes.length === 0 ? (
                <Text fontSize="sm" color={tokensHud.textoSecundario}>
                  Nenhuma sessão registrada ainda.
                </Text>
              ) : (
                dados.sessoesRecentes.map((sessao) => (
                  <Text key={sessao.uuid} asChild color={tokensHud.textoPrincipal}>
                    <Link to={`/app/sessoes/${sessao.uuid}`}>
                      {sessao.aoVivo ? '● ' : ''}
                      {sessao.titulo}
                    </Link>
                  </Text>
                ))
              )}
            </VStack>
          </CartaoTecnico>
        </SimpleGrid>
      ) : null}

      <SimpleGrid columns={{ base: 1, md: 2 }} gap="3">
        {ATALHOS.map((atalho) => {
          const Icone = atalho.icone
          return (
            <CartaoTecnico key={atalho.destino} interativo={false}>
              <VStack align="start" gap="3">
                <HStack gap="2" color={tokensHud.destaque}>
                  <Icone size={16} />
                  <Heading as="h2" size="sm" fontFamily="heading" textTransform="uppercase">
                    {atalho.titulo}
                  </Heading>
                </HStack>
                <Text fontSize="sm" color={tokensHud.textoSecundario}>
                  {atalho.descricao}
                </Text>
                <BotaoCortado asChild variante="fantasma" size="sm">
                  <Link to={atalho.destino}>Abrir</Link>
                </BotaoCortado>
              </VStack>
            </CartaoTecnico>
          )
        })}
      </SimpleGrid>
    </VStack>
  )
}
