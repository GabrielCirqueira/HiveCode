import { EstadoVazio, TituloDeSecao } from '@/shared/ui'
import { Container, VStack } from '@chakra-ui/react'

export function Component() {
  return (
    <Container maxW="6xl" px="0">
      <VStack gap="6" align="stretch">
        <TituloDeSecao numero="01." titulo="Meu Pool de Provedores" />
        <EstadoVazio
          titulo="Pool ainda não configurado"
          descricao="A ordenação sincronizada com o CLI será liberada no tópico 96."
        />
      </VStack>
    </Container>
  )
}
