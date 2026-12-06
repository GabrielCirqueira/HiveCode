import type { ProvedorCatalogo } from '@/features/modelos/types'
import { tokensHud } from '@/shared/tema/tokensHud'
import { BotaoCortado, CartaoTecnico, EtiquetaDeStatus } from '@/shared/ui'
import { formatarData } from '@/shared/utils/formatarData'
import { Box, Button, HStack, Heading, Text, VStack } from '@chakra-ui/react'
import { ChevronDown, ChevronUp, ExternalLink, KeyRound } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

export interface PropriedadesCartaoProvedor {
  provedor: ProvedorCatalogo
  autenticado: boolean
  temChaveCadastrada: boolean
  aoAbrirModalChave?: (slug: string) => void
}

function validarUrlHttps(url: string): string | null {
  try {
    const analisada = new URL(url)
    return analisada.protocol === 'https:' ? analisada.toString() : null
  } catch {
    return null
  }
}

function obterEtiquetaPlano(plano: ProvedorCatalogo['plano']) {
  if (plano === 'gratis') {
    return { variante: 'gratis' as const, rotulo: 'Grátis sem cartão' }
  }
  if (plano === 'gratis_com_cartao') {
    return { variante: 'gratis' as const, rotulo: 'Grátis com cartão' }
  }
  if (plano === 'credito_inicial') {
    return { variante: 'rapido' as const, rotulo: 'Crédito inicial' }
  }
  return { variante: 'pago' as const, rotulo: 'Pago barato' }
}

export function CartaoProvedor({
  provedor,
  autenticado,
  temChaveCadastrada,
  aoAbrirModalChave,
}: PropriedadesCartaoProvedor) {
  const [passosAbertos, setPassosAbertos] = useState(false)
  const urlCadastroSegura = validarUrlHttps(provedor.urlCadastro)
  const urlChavesSegura = validarUrlHttps(provedor.urlChaves)
  const seloPlano = obterEtiquetaPlano(provedor.plano)

  return (
    <CartaoTecnico>
      <VStack align="stretch" gap="4" h="full" justify="space-between">
        <VStack align="stretch" gap="3">
          <HStack justify="space-between" align="start" gap="2">
            <VStack align="start" gap="0.5">
              <Heading
                as="h3"
                size="md"
                fontFamily="heading"
                textTransform="uppercase"
                letterSpacing="wide"
                color={tokensHud.textoPrincipal}
              >
                {provedor.nome}
              </Heading>
              <Text fontFamily="mono" fontSize="xs" color={tokensHud.textoSuave}>
                Reset: {provedor.resetDeCota} · Verificado em {formatarData(provedor.verificadoEm)}
              </Text>
            </VStack>
            <Text fontFamily="mono" fontSize="sm" fontWeight="bold" color={tokensHud.destaque}>
              #{provedor.qualidadeParaCodigo}
            </Text>
          </HStack>

          <HStack gap="2" wrap="wrap">
            <EtiquetaDeStatus variante={seloPlano.variante}>{seloPlano.rotulo}</EtiquetaDeStatus>
            {provedor.privacidade === 'nao_treina' ? (
              <EtiquetaDeStatus variante="info">Não treina dados</EtiquetaDeStatus>
            ) : (
              <EtiquetaDeStatus variante="treina">
                {provedor.privacidade === 'exige_aceite'
                  ? 'Exige aceite de privacidade'
                  : 'Pode treinar dados'}
              </EtiquetaDeStatus>
            )}
            {provedor.exigeCartao ? (
              <EtiquetaDeStatus variante="pago">Exige cartão</EtiquetaDeStatus>
            ) : null}
            {provedor.exigeTelefone ? (
              <EtiquetaDeStatus variante="pago">Exige telefone</EtiquetaDeStatus>
            ) : null}
            {autenticado && temChaveCadastrada ? (
              <EtiquetaDeStatus variante="gratis">Chave cadastrada</EtiquetaDeStatus>
            ) : null}
          </HStack>

          <Text fontSize="sm" color={tokensHud.textoSecundario}>
            {provedor.limitesResumo}
          </Text>

          <VStack
            align="stretch"
            gap="1.5"
            p="3"
            bg={tokensHud.fundoPreto}
            borderWidth="1px"
            borderColor={tokensHud.bordaFina}
          >
            <Text fontFamily="mono" fontSize="xs" color={tokensHud.destaque}>
              MELHORES MODELOS
            </Text>
            {provedor.modelos.map((modelo) => (
              <HStack key={modelo.idDoModelo} justify="space-between" gap="2" wrap="wrap">
                <Text fontFamily="mono" fontSize="xs" color={tokensHud.textoPrincipal}>
                  {modelo.nome}
                </Text>
                <Text fontFamily="mono" fontSize="xs" color={tokensHud.textoSuave}>
                  {Math.round(modelo.contexto / 1000)}k ctx
                  {modelo.notaDeCodigo ? ` · nota ${modelo.notaDeCodigo.toFixed(1)}` : ''}
                </Text>
              </HStack>
            ))}
          </VStack>

          {provedor.passoAPasso.length > 0 ? (
            <Box>
              <Button
                variant="ghost"
                size="xs"
                px="0"
                color={tokensHud.destaque}
                onClick={() => setPassosAbertos((atual) => !atual)}
              >
                {passosAbertos ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                {passosAbertos ? 'Ocultar passo a passo' : 'Ver passo a passo para pegar a chave'}
              </Button>
              {passosAbertos ? (
                <VStack
                  align="start"
                  gap="1.5"
                  mt="2"
                  p="3"
                  bg={tokensHud.superficieElevada}
                  borderLeftWidth="2px"
                  borderColor={tokensHud.destaque}
                >
                  {provedor.passoAPasso.map((passo, indice) => (
                    <Text key={passo} fontSize="xs" color={tokensHud.textoSecundario}>
                      <Text as="span" fontFamily="mono" color={tokensHud.destaque}>
                        {`${indice + 1}. `}
                      </Text>
                      {passo}
                    </Text>
                  ))}
                </VStack>
              ) : null}
            </Box>
          ) : null}
        </VStack>

        <HStack gap="2" wrap="wrap" pt="2" borderTopWidth="1px" borderColor={tokensHud.bordaFina}>
          {urlCadastroSegura ? (
            <BotaoCortado asChild variante="fantasma" size="xs">
              <a href={urlCadastroSegura} target="_blank" rel="noopener noreferrer">
                Criar conta
                <ExternalLink size={12} />
              </a>
            </BotaoCortado>
          ) : null}

          {urlChavesSegura ? (
            <BotaoCortado asChild variante="fantasma" size="xs">
              <a href={urlChavesSegura} target="_blank" rel="noopener noreferrer">
                Onde pegar a chave
                <ExternalLink size={12} />
              </a>
            </BotaoCortado>
          ) : null}

          {autenticado ? (
            aoAbrirModalChave ? (
              <BotaoCortado
                variante="primario"
                size="xs"
                onClick={() => aoAbrirModalChave(provedor.slug)}
              >
                <KeyRound size={12} />
                Já tenho a chave
              </BotaoCortado>
            ) : (
              <BotaoCortado asChild variante="primario" size="xs">
                <Link to={`/app/chaves?provedor=${provedor.slug}`}>
                  <KeyRound size={12} />
                  Já tenho a chave
                </Link>
              </BotaoCortado>
            )
          ) : null}
        </HStack>
      </VStack>
    </CartaoTecnico>
  )
}
