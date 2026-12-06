import { tokensHud } from '@/shared/tema/tokensHud'
import { Box, HStack, Heading, Text } from '@chakra-ui/react'

export interface PropriedadesTituloDeSecao {
  numero: string
  titulo: string
  subtitulo?: string
}

export function TituloDeSecao({ numero, titulo, subtitulo }: PropriedadesTituloDeSecao) {
  return (
    <Box w="full">
      <HStack gap="3" align="center" w="full">
        <Text fontFamily="mono" fontSize="sm" fontWeight="semibold" color={tokensHud.destaque}>
          {numero}
        </Text>
        <Heading
          as="h2"
          fontSize={{ base: 'xl', md: '2xl' }}
          fontFamily="heading"
          textTransform="uppercase"
          letterSpacing="wider"
          color={tokensHud.textoPrincipal}
          flexShrink={0}
        >
          {titulo}
        </Heading>
        <Box flex="1" h="1px" bg={tokensHud.bordaFina} />
      </HStack>
      {subtitulo ? (
        <Text mt="2" fontSize="sm" color={tokensHud.textoSecundario}>
          {subtitulo}
        </Text>
      ) : null}
    </Box>
  )
}
