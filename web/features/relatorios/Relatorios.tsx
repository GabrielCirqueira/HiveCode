import { EstadoVazio, TituloDeSecao } from '@/shared/ui'
import { Container, VStack } from '@chakra-ui/react'

export function Component() {
  return (
    <Container maxW="6xl" px="0">
      <VStack gap="6" align="stretch">
        <TituloDeSecao numero="01." titulo="Relatórios de Erro" />
        <EstadoVazio
          titulo="Nenhum relatório recebido"
          descricao="Relatórios enviados pelo CLI com diagnóstico aparecerão nesta seção."
        />
      </VStack>
    </Container>
  )
}
