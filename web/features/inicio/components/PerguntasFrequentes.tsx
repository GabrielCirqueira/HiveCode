import { tokensHud } from '@/shared/tema/tokensHud'
import { CartaoTecnico } from '@/shared/ui'
import { Heading, SimpleGrid, Text, VStack } from '@chakra-ui/react'

const PERGUNTAS_FAQ = [
  {
    pergunta: 'O Hivecode é grátis?',
    resposta:
      'Sim. O CLI e o painel de gerenciamento são gratuitos. Você traz suas próprias chaves gratuitas (ou pagas, se preferir) direto das plataformas listadas no catálogo.',
  },
  {
    pergunta: 'O que acontece com o meu código?',
    resposta:
      'O CLI envia apenas os trechos necessários diretamente para o provedor de IA que você ativou. Provedores que podem treinar com dados ficam desligados por padrão até você habilitar explicitamente.',
  },
  {
    pergunta: 'Onde ficam minhas chaves de API?',
    resposta:
      'No servidor web elas ficam cifradas com libsodium secretbox (nonce único por registro) e nunca voltam ao navegador. No terminal são salvas em arquivo local com permissão 0600.',
  },
  {
    pergunta: 'O CLI funciona offline ou sem servidor web?',
    resposta:
      'Sim. Sem rede o CLI continua usando a última configuração sincronizada por até 30 dias, e você também pode usar o Hivecode totalmente local com .env sem vincular conta.',
  },
] as const

export function PerguntasFrequentes() {
  return (
    <SimpleGrid columns={{ base: 1, md: 2 }} gap="4">
      {PERGUNTAS_FAQ.map((item) => (
        <CartaoTecnico key={item.pergunta} interativo={false}>
          <VStack align="start" gap="2">
            <Heading as="h3" size="sm" fontFamily="heading" color={tokensHud.destaque}>
              {item.pergunta}
            </Heading>
            <Text fontSize="sm" color={tokensHud.textoSecundario}>
              {item.resposta}
            </Text>
          </VStack>
        </CartaoTecnico>
      ))}
    </SimpleGrid>
  )
}
