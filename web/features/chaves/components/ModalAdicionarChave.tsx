import type { ProvedorCatalogo } from '@/features/modelos/types'
import { tokensHud } from '@/shared/tema/tokensHud'
import { BotaoCortado, PainelHud } from '@/shared/ui'
import {
  Box,
  Button,
  Field,
  HStack,
  Heading,
  Input,
  NativeSelect,
  Text,
  VStack,
} from '@chakra-ui/react'
import { Eye, EyeOff, ShieldAlert, X } from 'lucide-react'
import { type FormEvent, useState } from 'react'
import { useGuardarChave } from '../hooks/useChaves'

export interface PropriedadesModalAdicionarChave {
  aberto: boolean
  provedores: ProvedorCatalogo[]
  provedorInicialSlug?: string
  aoFechar: () => void
}

export function ModalAdicionarChave({
  aberto,
  provedores,
  provedorInicialSlug,
  aoFechar,
}: PropriedadesModalAdicionarChave) {
  const slugPadrao = provedorInicialSlug || provedores[0]?.slug || ''
  const [slugSelecionado, setSlugSelecionado] = useState(slugPadrao)
  const [chave, setChave] = useState('')
  const [rotulo, setRotulo] = useState('')
  const [revelar, setRevelar] = useState(false)
  const [erroFormato, setErroFormato] = useState<string | null>(null)
  const { mutate, isPending } = useGuardarChave()

  if (!aberto) {
    return null
  }

  const slugEfetivo = provedorInicialSlug || slugSelecionado || provedores[0]?.slug || ''
  const provedorAtual = provedores.find((p) => p.slug === slugEfetivo)

  function aoSubmeter(evento: FormEvent) {
    evento.preventDefault()
    const limpa = chave.trim()
    if (limpa.length < 8) {
      setErroFormato('A chave parece curta demais. Cole a chave completa gerada na plataforma.')
      return
    }

    if (provedorAtual?.padraoDaChave) {
      try {
        const regex = new RegExp(provedorAtual.padraoDaChave)
        if (!regex.test(limpa)) {
          setErroFormato(
            `O prefixo ou formato não corresponde ao esperado para ${provedorAtual.nome}. Confira a chave antes de enviar.`
          )
          return
        }
      } catch {
        setErroFormato(null)
      }
    }

    setErroFormato(null)
    setChave('')
    setRevelar(false)

    mutate(
      {
        provedorSlug: slugEfetivo,
        chave: limpa,
        rotulo: rotulo.trim() || provedorAtual?.nome || slugEfetivo,
        verificarAgora: true,
      },
      {
        onSuccess: () => {
          setRotulo('')
          aoFechar()
        },
      }
    )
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
              ADICIONAR OU SUBSTITUIR CHAVE
            </Heading>
            <Button
              variant="ghost"
              size="xs"
              color={tokensHud.textoSecundario}
              aria-label="Fechar modal"
              onClick={() => {
                setChave('')
                setRevelar(false)
                aoFechar()
              }}
            >
              <X size={18} />
            </Button>
          </HStack>

          <Box
            p="3"
            bg={tokensHud.alertaFundo}
            borderLeftWidth="2px"
            borderColor={tokensHud.destaque}
          >
            <HStack gap="2" align="start">
              <Box color={tokensHud.destaque} pt="0.5">
                <ShieldAlert size={16} />
              </Box>
              <Text fontSize="xs" color={tokensHud.alertaTexto}>
                Depois de salva, a chave é cifrada com libsodium e nunca mais volta ao navegador.
                Chaves coladas em conversas ou prints devem ser rotacionadas no site do provedor.
              </Text>
            </HStack>
          </Box>

          <Box as="form" onSubmit={aoSubmeter}>
            <VStack align="stretch" gap="4">
              <Field.Root required>
                <Field.Label color={tokensHud.textoSecundario}>Provedor</Field.Label>
                <NativeSelect.Root>
                  <NativeSelect.Field
                    value={slugEfetivo}
                    onChange={(e) => {
                      setSlugSelecionado(e.target.value)
                      setErroFormato(null)
                    }}
                    bg={tokensHud.superficieEntrada}
                    borderColor={tokensHud.bordaAtiva}
                    color={tokensHud.textoPrincipal}
                  >
                    {provedores.map((p) => (
                      <option key={p.slug} value={p.slug}>
                        {p.nome}
                      </option>
                    ))}
                  </NativeSelect.Field>
                </NativeSelect.Root>
              </Field.Root>

              <Field.Root required invalid={Boolean(erroFormato)}>
                <Field.Label color={tokensHud.textoSecundario}>API Key</Field.Label>
                <HStack gap="2">
                  <Input
                    type={revelar ? 'text' : 'password'}
                    value={chave}
                    onChange={(e) => {
                      setChave(e.target.value)
                      if (erroFormato) setErroFormato(null)
                    }}
                    placeholder="Cole a chave gerada na plataforma"
                    autoComplete="off"
                    fontFamily="mono"
                    bg={tokensHud.superficieEntrada}
                    borderColor={tokensHud.bordaAtiva}
                    color={tokensHud.textoPrincipal}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    borderColor={tokensHud.bordaAtiva}
                    color={tokensHud.textoSecundario}
                    aria-label={revelar ? 'Ocultar chave' : 'Mostrar chave enquanto digita'}
                    onClick={() => setRevelar((atual) => !atual)}
                  >
                    {revelar ? <EyeOff size={16} /> : <Eye size={16} />}
                  </Button>
                </HStack>
                {erroFormato ? <Field.ErrorText>{erroFormato}</Field.ErrorText> : null}
              </Field.Root>

              <Field.Root>
                <Field.Label color={tokensHud.textoSecundario}>Rótulo opcional</Field.Label>
                <Input
                  type="text"
                  value={rotulo}
                  onChange={(e) => setRotulo(e.target.value)}
                  placeholder={provedorAtual?.nome ?? 'Ex.: Conta pessoal'}
                  bg={tokensHud.superficieEntrada}
                  borderColor={tokensHud.bordaAtiva}
                  color={tokensHud.textoPrincipal}
                />
              </Field.Root>

              <HStack justify="flex-end" gap="3" pt="2">
                <BotaoCortado
                  type="button"
                  variante="fantasma"
                  size="sm"
                  onClick={() => {
                    setChave('')
                    setRevelar(false)
                    aoFechar()
                  }}
                >
                  Cancelar
                </BotaoCortado>
                <BotaoCortado type="submit" variante="primario" size="sm" loading={isPending}>
                  Salvar e verificar
                </BotaoCortado>
              </HStack>
            </VStack>
          </Box>
        </VStack>
      </PainelHud>
    </Box>
  )
}
