import { EstadoVazio, TituloDeSecao } from '@/shared/ui'
import { Container, VStack } from '@chakra-ui/react'

export function Component() {
  return (
    <Container maxW="6xl" px="0">
      <VStack gap="6" align="stretch">
        <TituloDeSecao numero="01." titulo="Cofre de Chaves" />
        <EstadoVazio
          titulo="Nenhuma chave configurada"
          descricao="O cofre criptografado de chaves de provedores será liberado nos tópicos 88–89."
          rotuloAcao="Ver modelos"
          destinoAcao="/app/modelos"
        />
      </VStack>
    </Container>
  )
}
