import { tokensHud } from '@/shared/tema/tokensHud'
import { BotaoCortado } from '@/shared/ui/BotaoCortado'
import { PainelHud } from '@/shared/ui/PainelHud'
import { Box, Heading, Text, VStack } from '@chakra-ui/react'
import { AlertTriangle } from 'lucide-react'

export interface PropriedadesEstadoDeErro {
  titulo?: string
  mensagem: string
  aoTentarNovamente?: () => void
}

export function EstadoDeErro({
  titulo = 'Algo saiu do esperado',
  mensagem,
  aoTentarNovamente,
}: PropriedadesEstadoDeErro) {
  return (
    <PainelHud borderColor={tokensHud.perigoBorda} textAlign="center" py="10">
      <VStack gap="4" align="center" maxW="md" mx="auto">
        <Box color={tokensHud.perigoTexto}>
          <AlertTriangle size={32} />
        </Box>
        <Heading
          as="h3"
          size="md"
          fontFamily="heading"
          textTransform="uppercase"
          letterSpacing="wider"
          color={tokensHud.textoPrincipal}
        >
          {titulo}
        </Heading>
        <Text fontSize="sm" color={tokensHud.textoSecundario}>
          {mensagem}
        </Text>
        {aoTentarNovamente ? (
          <BotaoCortado variante="fantasma" mt="2" onClick={aoTentarNovamente}>
            Tentar de novo
          </BotaoCortado>
        ) : null}
      </VStack>
    </PainelHud>
  )
}
