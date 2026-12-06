import { EstadoVazio, TituloDeSecao } from '@/shared/ui'
import { Container, VStack } from '@chakra-ui/react'

export function Component() {
  return (
    <Container maxW="6xl" py="8">
      <VStack gap="6" align="stretch">
        <TituloDeSecao numero="01." titulo="Modelos e Provedores" />
        <EstadoVazio
          titulo="Catálogo de provedores em preparação"
          descricao="O catálogo público de IAs gratuitas e pagas será carregado a partir do tópico 87."
        />
      </VStack>
    </Container>
  )
}
