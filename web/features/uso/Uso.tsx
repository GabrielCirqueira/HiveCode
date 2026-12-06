import { EstadoVazio, TituloDeSecao } from '@/shared/ui'
import { Container, VStack } from '@chakra-ui/react'

export function Component() {
  return (
    <Container maxW="6xl" px="0">
      <VStack gap="6" align="stretch">
        <TituloDeSecao numero="01." titulo="Uso e Cotas" />
        <EstadoVazio
          titulo="Sem métricas de uso sincronizadas"
          descricao="O acompanhamento de requisições e cotas por provedor será alimentado após o uso do CLI."
        />
      </VStack>
    </Container>
  )
}
