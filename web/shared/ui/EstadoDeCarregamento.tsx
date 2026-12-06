import { tokensHud } from '@/shared/tema/tokensHud'
import { Box, SimpleGrid, Skeleton, VStack } from '@chakra-ui/react'

export interface PropriedadesEstadoDeCarregamento {
  linhas?: number
  colunas?: number
}

export function EstadoDeCarregamento({
  linhas = 3,
  colunas = 1,
}: PropriedadesEstadoDeCarregamento) {
  const itens = Array.from({ length: linhas }, (_, indice) => indice + 1)

  if (colunas > 1) {
    return (
      <SimpleGrid columns={{ base: 1, md: colunas }} gap="4" w="full">
        {itens.map((item) => (
          <Box
            key={item}
            p="5"
            bg={tokensHud.superficieBase}
            borderWidth="1px"
            borderColor={tokensHud.bordaFina}
          >
            <VStack gap="3" align="stretch">
              <Skeleton height="20px" width="55%" />
              <Skeleton height="14px" width="90%" />
              <Skeleton height="14px" width="75%" />
            </VStack>
          </Box>
        ))}
      </SimpleGrid>
    )
  }

  return (
    <VStack gap="3" align="stretch" w="full">
      {itens.map((item) => (
        <Box
          key={item}
          p="5"
          bg={tokensHud.superficieBase}
          borderWidth="1px"
          borderColor={tokensHud.bordaFina}
        >
          <VStack gap="2.5" align="stretch">
            <Skeleton height="18px" width="40%" />
            <Skeleton height="14px" width="85%" />
          </VStack>
        </Box>
      ))}
    </VStack>
  )
}
