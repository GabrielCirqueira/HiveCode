import type { ProvedorCatalogo } from '@/features/modelos/types'
import { tokensHud } from '@/shared/tema/tokensHud'
import { BotaoCortado, CartaoTecnico, EstadoDeCarregamento, EtiquetaDeStatus } from '@/shared/ui'
import { HStack, Heading, SimpleGrid, Text, VStack } from '@chakra-ui/react'
import { Link } from 'react-router-dom'

export interface PropriedadesPreviaModelos {
  provedores?: ProvedorCatalogo[]
  carregando: boolean
}

function obterVariantePlano(plano: ProvedorCatalogo['plano']) {
  if (plano === 'gratis') {
    return { variante: 'gratis' as const, texto: 'Grátis sem cartão' }
  }
  if (plano === 'gratis_com_cartao') {
    return { variante: 'gratis' as const, texto: 'Grátis com cartão' }
  }
  if (plano === 'credito_inicial') {
    return { variante: 'rapido' as const, texto: 'Crédito inicial' }
  }
  return { variante: 'pago' as const, texto: 'Pago' }
}

export function PreviaModelos({ provedores, carregando }: PropriedadesPreviaModelos) {
  if (carregando) {
    return <EstadoDeCarregamento linhas={3} colunas={3} />
  }

  const destaque = (provedores ?? []).slice(0, 3)
  if (destaque.length === 0) {
    return (
      <CartaoTecnico interativo={false}>
        <VStack align="start" gap="3">
          <Text color={tokensHud.textoSecundario} fontSize="sm">
            O catálogo público de provedores está sendo sincronizado. Explore todos os detalhes na
            página de Modelos.
          </Text>
          <BotaoCortado asChild variante="fantasma" size="sm">
            <Link to="/modelos">Abrir catálogo de modelos</Link>
          </BotaoCortado>
        </VStack>
      </CartaoTecnico>
    )
  }

  return (
    <VStack gap="5" align="stretch">
      <SimpleGrid columns={{ base: 1, md: 3 }} gap="4">
        {destaque.map((provedor) => {
          const seloPlano = obterVariantePlano(provedor.plano)
          return (
            <CartaoTecnico key={provedor.slug}>
              <VStack align="start" gap="3" h="full" justify="space-between">
                <VStack align="start" gap="2" w="full">
                  <HStack justify="space-between" w="full">
                    <Heading
                      as="h3"
                      size="md"
                      fontFamily="heading"
                      textTransform="uppercase"
                      color={tokensHud.textoPrincipal}
                    >
                      {provedor.nome}
                    </Heading>
                    <Text fontFamily="mono" fontSize="xs" color={tokensHud.destaque}>
                      #{provedor.qualidadeParaCodigo}
                    </Text>
                  </HStack>

                  <HStack gap="2" wrap="wrap">
                    <EtiquetaDeStatus variante={seloPlano.variante}>
                      {seloPlano.texto}
                    </EtiquetaDeStatus>
                    {provedor.privacidade === 'pode_treinar' ? (
                      <EtiquetaDeStatus variante="treina">Pode treinar</EtiquetaDeStatus>
                    ) : null}
                  </HStack>

                  <Text fontSize="sm" color={tokensHud.textoSecundario}>
                    {provedor.limitesResumo}
                  </Text>
                </VStack>

                <Text fontFamily="mono" fontSize="xs" color={tokensHud.textoSuave}>
                  {provedor.modelos[0]?.nome ?? 'Modelos compatíveis com ferramentas'}
                </Text>
              </VStack>
            </CartaoTecnico>
          )
        })}
      </SimpleGrid>

      <HStack justify="space-between" wrap="wrap" gap="3">
        <Text fontSize="sm" color={tokensHud.textoSecundario}>
          Total no catálogo atual: {provedores?.length} provedores verificados.
        </Text>
        <BotaoCortado asChild variante="fantasma" size="sm">
          <Link to="/modelos">Ver catálogo completo</Link>
        </BotaoCortado>
      </HStack>
    </VStack>
  )
}
