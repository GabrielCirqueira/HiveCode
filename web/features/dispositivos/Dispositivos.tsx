import { EstadoVazio, TituloDeSecao } from '@/shared/ui'
import { Container, VStack } from '@chakra-ui/react'

export function Component() {
  return (
    <Container maxW="6xl" px="0">
      <VStack gap="6" align="stretch">
        <TituloDeSecao numero="01." titulo="Dispositivos Vinculados" />
        <EstadoVazio
          titulo="Nenhum dispositivo vinculado"
          descricao="A vinculação por token e a lista de terminais ativos serão liberadas nos tópicos 91–93."
        />
      </VStack>
    </Container>
  )
}
