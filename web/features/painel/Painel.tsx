import { tokensHud } from '@/shared/tema/tokensHud'
import { BotaoCortado, CartaoTecnico, TituloDeSecao } from '@/shared/ui'
import { useAuthStore } from '@/stores'
import { Container, HStack, Heading, SimpleGrid, Text, VStack } from '@chakra-ui/react'
import { Cpu, KeyRound, Laptop, Layers } from 'lucide-react'
import { Link } from 'react-router-dom'

export function Component() {
  const usuario = useAuthStore((estado) => estado.usuario)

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
