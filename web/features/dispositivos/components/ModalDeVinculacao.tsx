import { useRelogioSegundo } from '@/shared/hooks/useRelogioSegundo'
import { tokensHud } from '@/shared/tema/tokensHud'
import { BotaoCortado, CampoDeCodigo, EtiquetaDeStatus, PainelHud } from '@/shared/ui'
import { toast } from '@/shared/ui/toaster'
import { Box, Button, HStack, Heading, Text, VStack } from '@chakra-ui/react'
import { Copy, RefreshCw, X } from 'lucide-react'
import type { TokenVinculacaoGerado } from '../types'

export interface PropriedadesModalDeVinculacao {
  aberto: boolean
  dados?: TokenVinculacaoGerado
  carregando: boolean
  aoGerarOutro: () => void
  aoFechar: () => void
}

function formatarContagem(restanteSegundos: number): string {
  const minutos = Math.floor(restanteSegundos / 60)
  const segundos = restanteSegundos % 60
  return `${String(minutos).padStart(2, '0')}:${String(segundos).padStart(2, '0')}`
}

export function ModalDeVinculacao({
  aberto,
  dados,
  carregando,
  aoGerarOutro,
  aoFechar,
}: PropriedadesModalDeVinculacao) {
  const agoraEmMs = useRelogioSegundo()

  if (!aberto) {
    return null
  }

  const expiraMs = dados ? new Date(dados.expiraEm).getTime() : 0
  const restanteSegundos = Math.max(0, Math.floor((expiraMs - agoraEmMs) / 1000))
  const expirado = Boolean(dados) && restanteSegundos <= 0

  async function copiarToken() {
    if (!dados) return
    try {
      await navigator.clipboard.writeText(dados.token)
      toast.success('Token copiado para a área de transferência.')
    } catch {
      toast.danger('Não foi possível copiar o token.')
    }
  }

  return (
    <Box
      position="fixed"
      inset="0"
      zIndex="modal"
      bg="blackAlpha.800"
      display="flex"
      alignItems="center"
      justifyContent="center"
      p="4"
    >
      <PainelHud maxW="lg" w="full" bg={tokensHud.fundoPreto}>
        <VStack align="stretch" gap="5">
          <HStack justify="space-between" align="center">
            <Heading
              as="h2"
              size="md"
              fontFamily="heading"
              textTransform="uppercase"
              letterSpacing="wider"
              color={tokensHud.textoPrincipal}
            >
              VINCULAR NOVO CLI
            </Heading>
            <Button
              variant="ghost"
              size="xs"
              color={tokensHud.textoSecundario}
              aria-label="Fechar modal de vinculação"
              onClick={aoFechar}
            >
              <X size={18} />
            </Button>
          </HStack>

          <Text fontSize="sm" color={tokensHud.textoSecundario}>
            Este token de uso único é exibido apenas uma vez e expira em 10 minutos. Cole-o no
            terminal para parear sua máquina.
          </Text>

          {dados ? (
            <VStack align="stretch" gap="4">
              <Box
                p="5"
                bg={tokensHud.superficieElevada}
                borderWidth="1px"
                borderColor={expirado ? tokensHud.perigoBorda : tokensHud.destaque}
                textAlign="center"
              >
                <VStack gap="2">
                  <Text
                    fontFamily="mono"
                    fontSize={{ base: '2xl', sm: '3xl' }}
                    fontWeight="bold"
                    letterSpacing="widest"
                    color={expirado ? tokensHud.perigoTexto : tokensHud.destaque}
                  >
                    {dados.token}
                  </Text>
                  <EtiquetaDeStatus variante={expirado ? 'treina' : 'rapido'}>
                    {expirado
                      ? 'Token expirado — gere outro'
                      : `Expira em ${formatarContagem(restanteSegundos)}`}
                  </EtiquetaDeStatus>
                </VStack>
              </Box>

              <HStack gap="2" wrap="wrap">
                <BotaoCortado variante="primario" size="sm" flex="1" onClick={copiarToken}>
                  <Copy size={14} />
                  Copiar token
                </BotaoCortado>
                <BotaoCortado
                  variante="fantasma"
                  size="sm"
                  loading={carregando}
                  onClick={aoGerarOutro}
                >
                  <RefreshCw size={14} />
                  Gerar outro
                </BotaoCortado>
              </HStack>

              <CampoDeCodigo
                rotulo="Comando pronto para colar no terminal"
                codigo={`hivecode login --token ${dados.token}`}
              />
            </VStack>
          ) : (
            <BotaoCortado variante="primario" loading={carregando} onClick={aoGerarOutro}>
              Gerar token de vinculação
            </BotaoCortado>
          )}
        </VStack>
      </PainelHud>
    </Box>
  )
}
