import { tokensHud } from '@/shared/tema/tokensHud'
import { BotaoCortado, PainelHud } from '@/shared/ui'
import { Container, Heading, Text, VStack } from '@chakra-ui/react'
import { Link } from 'react-router-dom'

export function Component() {
  return (
    <Container maxW="lg" py="16">
      <PainelHud textAlign="center" py="12">
        <VStack gap="5" align="center">
          <Text fontFamily="mono" fontSize="5xl" fontWeight="bold" color={tokensHud.destaque}>
            404
          </Text>
          <Heading
            as="h1"
            size="lg"
            fontFamily="heading"
            textTransform="uppercase"
            letterSpacing="wider"
            color={tokensHud.textoPrincipal}
          >
            ROTA NÃO ENCONTRADA
          </Heading>
          <Text fontSize="sm" color={tokensHud.textoSecundario}>
            O endereço acessado não existe ou foi movido dentro do Hivecode.
          </Text>
          <BotaoCortado asChild variante="primario">
            <Link to="/">Voltar ao início</Link>
          </BotaoCortado>
        </VStack>
      </PainelHud>
    </Container>
  )
}
