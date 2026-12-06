import { tokensHud } from '@/shared/tema/tokensHud'
import { toast } from '@/shared/ui/toaster'
import { Box, Button, HStack, Text } from '@chakra-ui/react'
import { Check, Copy } from 'lucide-react'
import { useState } from 'react'

export interface PropriedadesCampoDeCodigo {
  codigo: string
  rotulo?: string
  aoCopiar?: () => void
}

export function CampoDeCodigo({ codigo, rotulo, aoCopiar }: PropriedadesCampoDeCodigo) {
  const [copiado, setCopiado] = useState(false)

  async function copiar() {
    try {
      await navigator.clipboard.writeText(codigo)
      setCopiado(true)
      toast.success('Comando copiado para a área de transferência.')
      aoCopiar?.()
      window.setTimeout(() => setCopiado(false), 2000)
    } catch {
      toast.danger('Não foi possível copiar automaticamente.')
    }
  }

  return (
    <Box
      bg={tokensHud.fundoPreto}
      borderWidth="1px"
      borderColor={tokensHud.bordaFina}
      w="full"
      overflow="hidden"
    >
      {rotulo ? (
        <HStack
          justify="space-between"
          px="3"
          py="1.5"
          bg={tokensHud.superficieElevada}
          borderBottomWidth="1px"
          borderColor={tokensHud.bordaFina}
        >
          <Text
            fontFamily="mono"
            fontSize="xs"
            color={tokensHud.textoSecundario}
            textTransform="uppercase"
            letterSpacing="wider"
          >
            {rotulo}
          </Text>
          <Button
            size="xs"
            variant="ghost"
            color={copiado ? tokensHud.sucessoTexto : tokensHud.destaque}
            onClick={copiar}
          >
            {copiado ? <Check size={14} /> : <Copy size={14} />}
            {copiado ? 'Copiado' : 'Copiar'}
          </Button>
        </HStack>
      ) : null}
      <HStack justify="space-between" align="center" px="4" py="3" gap="3">
        <Text
          as="pre"
          fontFamily="mono"
          fontSize="sm"
          color={tokensHud.textoPrincipal}
          whiteSpace="pre-wrap"
          wordBreak="break-all"
          flex="1"
        >
          {codigo}
        </Text>
        {!rotulo ? (
          <Button
            size="xs"
            variant="ghost"
            color={copiado ? tokensHud.sucessoTexto : tokensHud.destaque}
            onClick={copiar}
            flexShrink={0}
          >
            {copiado ? <Check size={14} /> : <Copy size={14} />}
            {copiado ? 'Copiado' : 'Copiar'}
          </Button>
        ) : null}
      </HStack>
    </Box>
  )
}
