import { EstadoVazio, TituloDeSecao } from '@/shared/ui'
import { Container, VStack } from '@chakra-ui/react'

export function Component() {
  return (
    <Container maxW="6xl" py="8">
      <VStack gap="6" align="stretch">
        <TituloDeSecao numero="01." titulo="Instalar o Hivecode CLI" />
        <EstadoVazio
          titulo="Instalador e versão em preparação"
          descricao="Os comandos por plataforma e o manifesto de release serão ativados no tópico 90."
        />
      </VStack>
    </Container>
  )
}
