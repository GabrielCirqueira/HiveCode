import { tokensHud } from '@/shared/tema/tokensHud'
import { EtiquetaDeStatus, PainelHud } from '@/shared/ui'
import { Box, HStack, Text, VStack } from '@chakra-ui/react'

export function DemonstracaoTerminal() {
  return (
    <PainelHud p="0" overflow="hidden">
      <HStack
        justify="space-between"
        px="4"
        py="2.5"
        bg={tokensHud.superficieElevada}
        borderBottomWidth="1px"
        borderColor={tokensHud.bordaFina}
      >
        <Text fontFamily="mono" fontSize="xs" color={tokensHud.destaque}>
          ◆ HIVECODE TERMINAL · TROCA AUTOMÁTICA DE PROVEDOR
        </Text>
        <EtiquetaDeStatus variante="rapido">POOL ATIVO</EtiquetaDeStatus>
      </HStack>

      <VStack align="stretch" gap="2.5" p="5" fontFamily="mono" fontSize="sm">
        <Text color={tokensHud.textoPrincipal}>
          <Text as="span" color={tokensHud.destaque}>
            {'❯ '}
          </Text>
          corrija a validação de e-mail e rode a verificação de tipos
        </Text>

        <Text color={tokensHud.textoSecundario} fontSize="xs">
          ▸ Leu 3 arquivos · 0 falhas (Ctrl+O detalhes)
        </Text>

        <Box
          px="3"
          py="2"
          bg={tokensHud.alertaFundo}
          borderLeftWidth="2px"
          borderColor={tokensHud.destaque}
          transition="opacity 300ms ease"
          _motionReduce={{ transition: 'none' }}
        >
          <Text fontSize="xs" color={tokensHud.alertaTexto}>
            · groq → mistral (codestral-latest) · limite atingido, volta em 45s
          </Text>
        </Box>

        <Text color={tokensHud.sucessoTexto} fontSize="xs">
          ✓ Editar src/DataObject/Conta/CadastrarContaDTO.php (+3/-1)
        </Text>

        <Text color={tokensHud.sucessoTexto} fontSize="xs">
          ✓ Verificação pós-edição: 0 erros
        </Text>

        <HStack gap="2" pt="1">
          <Text color={tokensHud.textoPrincipal} fontSize="xs">
            Validação corrigida sem perder o contexto da tarefa.
          </Text>
          <Box
            w="8px"
            h="14px"
            bg={tokensHud.destaque}
            animation="pulse 1.2s ease-in-out infinite"
            _motionReduce={{ animation: 'none' }}
          />
        </HStack>
      </VStack>
    </PainelHud>
  )
}
