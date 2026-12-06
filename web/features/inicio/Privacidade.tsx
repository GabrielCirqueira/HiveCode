import { tokensHud } from '@/shared/tema/tokensHud'
import { TituloDeSecao } from '@/shared/ui'
import { Container, Text, VStack } from '@chakra-ui/react'

export function Component() {
  return (
    <Container maxW="3xl" py="10">
      <VStack align="stretch" gap="4">
        <TituloDeSecao numero="01" titulo="Privacidade" />
        <Text color={tokensHud.textoSecundario}>
          O CLI guarda o journal completo na sua máquina. O que sobe para a web passa por redação de
          segredos. `/privado` e `--sem-conteudo` deixam a sessão ou o relatório sem o conteúdo. O
          modo `--offline` não contata o servidor.
        </Text>
        <Text color={tokensHud.textoSecundario}>
          Sessões sem relatório são apagadas após 30 dias. Relatórios ficam até você apagá-los.
          Chaves de provedor ficam cifradas no cofre e não entram na exportação. Só a sua conta lê
          sessões, relatórios e chaves.
        </Text>
        <Text color={tokensHud.textoSecundario}>
          Apagar as sessões remove também os relatórios ligados a elas. Apagar a conta remove o
          cofre, os dispositivos, as sessões, os relatórios e revoga as credenciais do CLI.
        </Text>
      </VStack>
    </Container>
  )
}
