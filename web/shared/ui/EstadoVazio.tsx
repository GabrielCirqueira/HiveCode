import { tokensHud } from '@/shared/tema/tokensHud'
import { BotaoCortado } from '@/shared/ui/BotaoCortado'
import { PainelHud } from '@/shared/ui/PainelHud'
import { Box, Heading, Text, VStack } from '@chakra-ui/react'
import { Inbox } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

export interface PropriedadesEstadoVazio {
  titulo: string
  descricao: string
  rotuloAcao?: string
  destinoAcao?: string
  aoAcionar?: () => void
  icone?: ReactNode
}

export function EstadoVazio({
  titulo,
  descricao,
  rotuloAcao,
  destinoAcao,
  aoAcionar,
  icone,
}: PropriedadesEstadoVazio) {
  return (
    <PainelHud textAlign="center" py="10">
      <VStack gap="4" align="center" maxW="md" mx="auto">
        <Box color={tokensHud.destaque}>{icone ?? <Inbox size={32} />}</Box>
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
          {descricao}
        </Text>
        {rotuloAcao && destinoAcao ? (
          <BotaoCortado asChild variante="primario" mt="2">
            <Link to={destinoAcao}>{rotuloAcao}</Link>
          </BotaoCortado>
        ) : null}
        {rotuloAcao && !destinoAcao && aoAcionar ? (
          <BotaoCortado variante="primario" mt="2" onClick={aoAcionar}>
            {rotuloAcao}
          </BotaoCortado>
        ) : null}
      </VStack>
    </PainelHud>
  )
}
