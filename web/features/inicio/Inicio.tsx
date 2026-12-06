import { EstadoVazio, TituloDeSecao } from '@/shared/ui'
import { Container, VStack } from '@chakra-ui/react'

export function Component() {
  return (
    <Container maxW="6xl" py="8">
      <VStack gap="6" align="stretch">
        <TituloDeSecao numero="01." titulo="Hivecode" />
        <EstadoVazio
          titulo="Página inicial em preparação"
          descricao="O conteúdo completo da apresentação pública será ativado no tópico 85."
          rotuloAcao="Criar conta"
          destinoAcao="/cadastrar"
        />
      </VStack>
    </Container>
  )
}
