import { tokensHud } from '@/shared/tema/tokensHud'
import { Box, HStack, Heading, Text } from '@chakra-ui/react'
import { useLocation } from 'react-router-dom'

export interface PropriedadesTituloDeSecao {
  numero: string
  titulo: string
  subtitulo?: string
}

export function TituloDeSecao({ numero, titulo, subtitulo }: PropriedadesTituloDeSecao) {
  const noPainel = useLocation().pathname.startsWith('/app')

  if (noPainel) {
    return (
      <Box w="full" borderLeftWidth="3px" borderColor={tokensHud.destaque} pl="4">
        <Heading
          as="h2"
          fontSize={{ base: 'lg', md: 'xl' }}
          fontFamily="heading"
          textTransform="uppercase"
          letterSpacing="wide"
          color={tokensHud.textoPrincipal}
        >
          {titulo}
        </Heading>
        {subtitulo ? (
          <Text mt="1" fontSize="sm" color={tokensHud.textoSecundario} maxW="3xl">
            {subtitulo}
          </Text>
        ) : null}
      </Box>
    )
  }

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
