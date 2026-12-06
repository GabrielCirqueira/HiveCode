import { Box, Code, Text } from '@chakra-ui/react'

export function TextoDaMensagem({ texto }: { texto: string }) {
  const blocos = texto.split('```')
  return (
    <Box>
      {blocos.map((bloco, indice) =>
        indice % 2 === 1 ? (
          <Box
            key={`${indice}-${bloco.slice(0, 12)}`}
            as="pre"
            whiteSpace="pre-wrap"
            fontFamily="mono"
            fontSize="sm"
            p="3"
            my="2"
            bg="bg.muted"
            borderRadius="md"
          >
            {bloco.replace(/^[a-z]+\n/, '')}
          </Box>
        ) : (
          <Text key={`${indice}-t`} whiteSpace="pre-wrap">
            {bloco
              .split('`')
              .map((parte, parteIndice) =>
                parteIndice % 2 === 1 ? (
                  <Code key={`${parteIndice}-${parte.slice(0, 8)}`}>{parte}</Code>
                ) : (
                  parte
                )
              )}
          </Text>
        )
      )}
    </Box>
  )
}
