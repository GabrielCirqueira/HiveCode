import { api } from '@/config/api'
import { tokensHud } from '@/shared/tema/tokensHud'
import type { RespostaApi } from '@/shared/types/api'
import { BotaoCortado, CartaoTecnico, TituloDeSecao } from '@/shared/ui'
import { useAuthStore } from '@/stores'
import { Box, Container, HStack, Heading, SimpleGrid, Text, VStack } from '@chakra-ui/react'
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
    <Container maxW="6xl" px="0">
      <VStack gap="8" align="stretch">
        <VStack gap="2" align="start">
          <Heading
            as="h1"
            size="2xl"
            fontFamily="heading"
            textTransform="uppercase"
            letterSpacing="wider"
            color={tokensHud.textoPrincipal}
          >
            PAINEL DE CONTROLE
          </Heading>
          <Text color={tokensHud.textoSecundario}>
            Olá, {usuario?.nome || 'desenvolvedor'}. Configure suas chaves de IA, ordene o pool e
            vincule seu CLI.
          </Text>
        </VStack>

        {dados && dados.checklist.length > 0 ? (
          <VStack align="stretch" gap="2">
            <TituloDeSecao numero="00." titulo="Começo guiado" />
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
        ) : null}
        {dados ? (
          <SimpleGrid columns={{ base: 1, md: 4 }} gap="4">
            <CartaoTecnico>
              <Text>Dispositivos</Text>
              <Text fontSize="xl">
                {dados.dispositivos.online}/{dados.dispositivos.total} online
              </Text>
            </CartaoTecnico>
            <CartaoTecnico>
              <Text>Chaves</Text>
              <Text fontSize="xl">
                {dados.chaves.validas}/{dados.chaves.total}
              </Text>
              <Text fontSize="sm">{dados.chaves.alertas} alertas</Text>
            </CartaoTecnico>
            <CartaoTecnico>
              <Text>Relatórios abertos</Text>
              <Text fontSize="xl">{dados.relatoriosAbertos}</Text>
            </CartaoTecnico>
            <CartaoTecnico>
              <Text>Em espera</Text>
              <Text fontSize="sm">
                {dados.emEspera.map((item) => item.provedor).join(', ') || 'nenhum'}
              </Text>
            </CartaoTecnico>
          </SimpleGrid>
        ) : null}
        {dados ? (
          <VStack align="stretch" gap="2">
            <TituloDeSecao numero="02." titulo="Semana por provedor" />
            {dados.semana.map((item) => (
              <Box key={item.provedor}>
                <Text fontSize="sm">
                  {item.provedor}: {item.pedidos} pedidos · {item.trocas} trocas · {item.limite}{' '}
                  limites
                </Text>
                <Box
                  h="2"
                  bg={tokensHud.destaque}
                  width={`${Math.round((item.pedidos / maior) * 100)}%`}
                />
              </Box>
            ))}
            {dados.sessoesRecentes.map((sessao) => (
              <Text key={sessao.uuid} asChild>
                <Link to={`/app/sessoes/${sessao.uuid}`}>{sessao.titulo}</Link>
              </Text>
            ))}
          </VStack>
        ) : null}
        <TituloDeSecao numero="01." titulo="Atalhos rápidos" />
        <SimpleGrid columns={{ base: 1, md: 2 }} gap="4">
          <CartaoTecnico>
            <VStack gap="3" align="start">
              <HStack gap="2" color={tokensHud.destaque}>
                <Cpu size={18} />
                <Heading as="h3" size="sm" fontFamily="heading" textTransform="uppercase">
                  Catálogo de modelos
                </Heading>
              </HStack>
              <Text fontSize="sm" color={tokensHud.textoSecundario}>
                Veja os provedores gratuitos e pagos ordenados por qualidade para código.
              </Text>
              <BotaoCortado asChild variante="fantasma" size="sm">
                <Link to="/app/modelos">Explorar modelos</Link>
              </BotaoCortado>
            </VStack>
          </CartaoTecnico>

          <CartaoTecnico>
            <VStack gap="3" align="start">
              <HStack gap="2" color={tokensHud.destaque}>
                <KeyRound size={18} />
                <Heading as="h3" size="sm" fontFamily="heading" textTransform="uppercase">
                  Cofre de chaves
                </Heading>
              </HStack>
              <Text fontSize="sm" color={tokensHud.textoSecundario}>
                Salve e verifique suas API keys criptografadas com libsodium no servidor.
              </Text>
              <BotaoCortado asChild variante="primario" size="sm">
                <Link to="/app/chaves">Gerenciar chaves</Link>
              </BotaoCortado>
            </VStack>
          </CartaoTecnico>

          <CartaoTecnico>
            <VStack gap="3" align="start">
              <HStack gap="2" color={tokensHud.destaque}>
                <Layers size={18} />
                <Heading as="h3" size="sm" fontFamily="heading" textTransform="uppercase">
                  Meu pool
                </Heading>
              </HStack>
              <Text fontSize="sm" color={tokensHud.textoSecundario}>
                Ordene os provedores que o CLI usará primeiro e controle liga/desliga.
              </Text>
              <BotaoCortado asChild variante="fantasma" size="sm">
                <Link to="/app/pool">Configurar pool</Link>
              </BotaoCortado>
            </VStack>
          </CartaoTecnico>

          <CartaoTecnico>
            <VStack gap="3" align="start">
              <HStack gap="2" color={tokensHud.destaque}>
                <Laptop size={18} />
                <Heading as="h3" size="sm" fontFamily="heading" textTransform="uppercase">
                  Dispositivos CLI
                </Heading>
              </HStack>
              <Text fontSize="sm" color={tokensHud.textoSecundario}>
                Gere tokens HIVE-XXXX-XXXX e controle quais terminais estão vinculados.
              </Text>
              <BotaoCortado asChild variante="fantasma" size="sm">
                <Link to="/app/dispositivos">Ver dispositivos</Link>
              </BotaoCortado>
            </VStack>
          </CartaoTecnico>
        </SimpleGrid>
      </VStack>
    </Container>
  )
}
