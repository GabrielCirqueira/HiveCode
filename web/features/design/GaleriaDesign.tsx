import { tokensHud } from '@/shared/tema/tokensHud'
import {
  BotaoCortado,
  CampoDeCodigo,
  CartaoTecnico,
  EtiquetaDeStatus,
  PainelHud,
  TituloDeSecao,
} from '@/shared/ui'
import { Container, HStack, Heading, SimpleGrid, Text, VStack } from '@chakra-ui/react'
import { Navigate } from 'react-router-dom'

export function Component() {
  if (!import.meta.env.DEV) {
    return <Navigate to="/app" replace />
  }

  return (
    <Container maxW="6xl" py="10">
      <VStack gap="10" align="stretch">
        <VStack gap="2" align="start">
          <EtiquetaDeStatus variante="info">SOMENTE DESENVOLVIMENTO</EtiquetaDeStatus>
          <Heading
            as="h1"
            size="2xl"
            fontFamily="heading"
            textTransform="uppercase"
            letterSpacing="wider"
            color={tokensHud.textoPrincipal}
          >
            GALERIA DE COMPONENTES HUD
          </Heading>
          <Text color={tokensHud.textoSecundario}>
            Sistema visual preto com destaque âmbar da paleta gerada por
            scripts/gerar-paleta-brand.sh.
          </Text>
        </VStack>

        <VStack gap="4" align="stretch">
          <TituloDeSecao
            numero="01."
            titulo="Botões e Etiquetas"
            subtitulo="Contraste mínimo 4,5:1 e cantos cortados estilo HUD."
          />
          <PainelHud>
            <VStack gap="5" align="start">
              <HStack gap="3" wrap="wrap">
                <BotaoCortado variante="primario">Ação primária</BotaoCortado>
                <BotaoCortado variante="fantasma">Ação secundária</BotaoCortado>
                <BotaoCortado variante="perigo">Revogar acesso</BotaoCortado>
              </HStack>
              <HStack gap="2" wrap="wrap">
                <EtiquetaDeStatus variante="gratis">Grátis sem cartão</EtiquetaDeStatus>
                <EtiquetaDeStatus variante="pago">Pago barato</EtiquetaDeStatus>
                <EtiquetaDeStatus variante="treina">Pode treinar dados</EtiquetaDeStatus>
                <EtiquetaDeStatus variante="rapido">Ultra rápido</EtiquetaDeStatus>
                <EtiquetaDeStatus variante="info">Verificado hoje</EtiquetaDeStatus>
              </HStack>
            </VStack>
          </PainelHud>
        </VStack>

        <VStack gap="4" align="stretch">
          <TituloDeSecao
            numero="02."
            titulo="Cartões Técnicos e Código"
            subtitulo="Componentes de conteúdo técnico e blocos copiáveis em JetBrains Mono."
          />
          <SimpleGrid columns={{ base: 1, md: 2 }} gap="4">
            <CartaoTecnico>
              <VStack gap="2" align="start">
                <HStack justify="space-between" w="full">
                  <Heading as="h3" size="md" fontFamily="heading" color={tokensHud.textoPrincipal}>
                    GROQ
                  </Heading>
                  <EtiquetaDeStatus variante="rapido">Rápido</EtiquetaDeStatus>
                </HStack>
                <Text fontSize="sm" color={tokensHud.textoSecundario}>
                  Cartão técnico com borda fina e transição sutil no hover respeitando
                  prefers-reduced-motion.
                </Text>
              </VStack>
            </CartaoTecnico>
            <CartaoTecnico>
              <VStack gap="3" align="stretch">
                <Heading as="h3" size="md" fontFamily="heading" color={tokensHud.textoPrincipal}>
                  COMANDO DE VINCULAÇÃO
                </Heading>
                <CampoDeCodigo rotulo="Terminal" codigo="hivecode login --token HIVE-7K9M-2P4X" />
              </VStack>
            </CartaoTecnico>
          </SimpleGrid>
        </VStack>
      </VStack>
    </Container>
  )
}
