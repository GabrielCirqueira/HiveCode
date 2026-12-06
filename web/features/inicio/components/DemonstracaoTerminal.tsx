import { EtiquetaDeStatus, PainelHud } from '@/shared/ui'
import { Box, HStack, Text, VStack } from '@chakra-ui/react'

export function DemonstracaoTerminal() {
  return (
    <PainelHud p="0" overflow="hidden">
      <HStack
        justify="space-between"
        px="4"
        py="2.5"
        bg={'hivecode.grey.950'}
        borderBottomWidth="1px"
        borderColor={'hivecode.grey.800'}
      >
        <Text fontFamily="mono" fontSize="xs" color={'hivecode.brand.200'}>
          ◆ HIVECODE TERMINAL · TROCA AUTOMÁTICA DE PROVEDOR
        </Text>
        <EtiquetaDeStatus variante="rapido">POOL ATIVO</EtiquetaDeStatus>
      </HStack>

      <VStack align="stretch" gap="2.5" p="5" fontFamily="mono" fontSize="sm">
        <Text color={'hivecode.grey.50'}>
          <Text as="span" color={'hivecode.brand.200'}>
            {'❯ '}
          </Text>
          corrija a validação de e-mail e rode a verificação de tipos
        </Text>

        <Text color={'hivecode.grey.300'} fontSize="xs">
          ▸ Leu 3 arquivos · 0 falhas (Ctrl+O detalhes)
        </Text>

        <Box
          px="3"
          py="2"
          bg={'hivecode.brand.950'}
          borderLeftWidth="2px"
          borderColor={'hivecode.brand.200'}
          transition="opacity 300ms ease"
          _motionReduce={{ transition: 'none' }}
        >
          <Text fontSize="xs" color={'hivecode.brand.200'}>
            · groq → mistral (codestral-latest) · limite atingido, volta em 45s
          </Text>
        </Box>

        <Text color={'hivecode.green.200'} fontSize="xs">
          ✓ Editar src/DataObject/Conta/CadastrarContaDTO.php (+3/-1)
        </Text>

        <Text color={'hivecode.green.200'} fontSize="xs">
          ✓ Verificação pós-edição: 0 erros
        </Text>

        <HStack gap="2" pt="1">
          <Text color={'hivecode.grey.50'} fontSize="xs">
            Validação corrigida sem perder o contexto da tarefa.
          </Text>
          <Box
            w="8px"
            h="14px"
            bg={'hivecode.brand.200'}
            animation="pulse 1.2s ease-in-out infinite"
            _motionReduce={{ animation: 'none' }}
          />
        </HStack>
      </VStack>
    </PainelHud>
  )
}
