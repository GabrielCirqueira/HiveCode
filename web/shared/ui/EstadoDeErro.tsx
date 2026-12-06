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
    <PainelHud borderColor={'hivecode.red.700'} textAlign="center" py="10">
      <VStack gap="4" align="center" maxW="md" mx="auto">
        <Box color={'hivecode.red.200'}>
          <AlertTriangle size={32} />
        </Box>
        <Heading
          as="h3"
          size="md"
          fontFamily="heading"
          textTransform="uppercase"
          letterSpacing="wider"
          color={'hivecode.grey.50'}
        >
          {titulo}
        </Heading>
        <Text fontSize="sm" color={'hivecode.grey.300'}>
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
