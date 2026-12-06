import { tokensHud } from '@/shared/tema/tokensHud'
import { PainelHud, TituloDeSecao } from '@/shared/ui'
import { formatarDataHora } from '@/shared/utils/formatarData'
import { useAuthStore } from '@/stores'
import { Container, SimpleGrid, Text, VStack } from '@chakra-ui/react'
import { Atividade } from './Atividade'
import { MeusDados } from './MeusDados'

export function Component() {
  const usuario = useAuthStore((estado) => estado.usuario)

  return (
    <Container maxW="6xl" px="0">
      <VStack gap="6" align="stretch">
        <TituloDeSecao
          numero="01."
          titulo="Minha Conta"
          subtitulo="Dados cadastrais da sua conta Hivecode."
        />
        <PainelHud>
          <SimpleGrid columns={{ base: 1, md: 3 }} gap="6">
            <VStack align="start" gap="1">
              <Text fontFamily="mono" fontSize="xs" color={tokensHud.textoSuave}>
                NOME
              </Text>
              <Text color={tokensHud.textoPrincipal} fontWeight="semibold">
                {usuario?.nome || '—'}
              </Text>
            </VStack>
            <VStack align="start" gap="1">
              <Text fontFamily="mono" fontSize="xs" color={tokensHud.textoSuave}>
                E-MAIL
              </Text>
              <Text color={tokensHud.textoPrincipal} fontWeight="semibold">
                {usuario?.email || '—'}
              </Text>
            </VStack>
            <VStack align="start" gap="1">
              <Text fontFamily="mono" fontSize="xs" color={tokensHud.textoSuave}>
                CRIADA EM
              </Text>
              <Text color={tokensHud.textoPrincipal} fontWeight="semibold">
                {usuario?.criadoEm ? formatarDataHora(usuario.criadoEm) : '—'}
              </Text>
            </VStack>
          </SimpleGrid>
        </PainelHud>
        <Atividade />
        <MeusDados />
      </VStack>
    </Container>
  )
}
