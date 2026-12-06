import { EstadoVazio, TituloDeSecao } from '@/shared/ui'
import { Container, VStack } from '@chakra-ui/react'

export function Component() {
  return (
    <Container maxW="6xl" px="0">
      <VStack gap="6" align="stretch">
        <TituloDeSecao numero="01." titulo="Sessões Sincronizadas" />
        <EstadoVazio
          titulo="Nenhuma sessão registrada na web"
          descricao="Quando o envio de sessões do CLI estiver habilitado na Parte 5, seu histórico aparecerá aqui."
        />
      </VStack>
    </Container>
  )
}
