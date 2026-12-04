import {
  atalhosPrincipais,
  COMANDO_DE_INSTALACAO,
  passosDoEnv,
  primeiroUso,
  requisitos,
} from '@/features/hivecode/conteudoDaPagina'
import {
  Badge,
  Box,
  Button,
  Code,
  Heading,
  HStack,
  SimpleGrid,
  Text,
  VStack,
} from '@chakra-ui/react'
import { CheckCircle2, Copy, KeyRound, Keyboard, Rocket, Terminal } from 'lucide-react'
import { type ReactNode, useState } from 'react'

async function copiarTexto(texto: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texto)
    return true
  } catch {
    return false
  }
}

function BlocoDeComando({ comando }: { readonly comando: string }) {
  const [copiado, setCopiado] = useState(false)
  return (
    <HStack
      bg="catalist.grey.100"
      borderWidth="1px"
      rounded="xl"
      px="4"
      py="3"
      fontFamily="mono"
      fontSize="sm"
      w="full"
      gap="3"
      align="start"
    >
      <Terminal size={16} style={{ flexShrink: 0, marginTop: 2 }} />
      <Code flex="1" bg="transparent" whiteSpace="pre-wrap" fontSize="sm">
        {comando}
      </Code>
      <Button
        type="button"
        size="xs"
        variant="outline"
        flexShrink="0"
        onClick={() => {
          void copiarTexto(comando).then((ok) => {
            if (ok) {
              setCopiado(true)
              window.setTimeout(() => setCopiado(false), 1500)
            }
          })
        }}
      >
        {copiado ? <CheckCircle2 size={14} /> : <Copy size={14} />}
        {copiado ? 'Copiado' : 'Copiar'}
      </Button>
    </HStack>
  )
}

function Secao({
  badge,
  titulo,
  descricao,
  children,
}: {
  readonly badge: string
  readonly titulo: string
  readonly descricao: string
  readonly children: ReactNode
}) {
  return (
    <Box as="section" maxW="6xl" mx="auto" px="6" py="12">
      <VStack align="start" gap="2" mb="8">
        <Badge variant="subtle" colorPalette="brand">
          {badge}
        </Badge>
        <Heading as="h2" size="2xl">
          {titulo}
        </Heading>
        <Text color="catalist.grey.600" fontSize="sm" maxW="2xl">
          {descricao}
        </Text>
      </VStack>
      {children}
    </Box>
  )
}

export function Component() {
  return (
    <Box>
      <Box as="section" borderBottomWidth="1px" bg="catalist.grey.0">
        <VStack
          maxW="6xl"
          mx="auto"
          px="6"
          pt="16"
          pb="12"
          align="start"
          gap="5"
          textAlign="left"
        >
          <Badge variant="subtle" colorPalette="brand">
            <Rocket size={12} />
            Hivecode CLI
          </Badge>
          <Heading as="h1" fontSize={{ base: '4xl', md: '5xl' }} fontWeight="black" letterSpacing="tight">
            Instale o Hivecode
          </Heading>
          <Text color="catalist.grey.600" maxW="2xl" fontSize="md">
            Agente de código no terminal com pool de provedores, TUI e fallback automático quando a
            cota acaba. Um comando instala o binário; o resto é configurar as chaves e começar.
          </Text>
          <BlocoDeComando comando={COMANDO_DE_INSTALACAO} />
          <Text fontSize="xs" color="catalist.grey.600">
            O script detecta o SO, baixa a release `hivecode-v*` e instala em `~/.local/bin`.
          </Text>
        </VStack>
      </Box>

      <Secao
        badge="Requisitos"
        titulo="Antes de instalar"
        descricao="O binário não precisa de Bun em produção. Só as chaves de API."
      >
        <SimpleGrid columns={{ base: 1, md: 3 }} gap="4">
          {requisitos.map((item) => (
            <HStack
              key={item}
              p="4"
              rounded="xl"
              borderWidth="1px"
              bg="catalist.grey.0"
              align="start"
              gap="3"
            >
              <CheckCircle2 size={18} color="var(--chakra-colors-catalist-green-600)" />
              <Text fontSize="sm">{item}</Text>
            </HStack>
          ))}
        </SimpleGrid>
      </Secao>

      <Box bg="catalist.grey.100" borderYWidth="1px">
        <Secao
          badge=".env"
          titulo="Configure as chaves"
          descricao="As chaves nunca vão para logs, eventos ou para o modelo."
        >
          <VStack align="stretch" gap="4">
            {passosDoEnv.map((passo, indice) => (
              <HStack key={passo.titulo} align="start" gap="4">
                <Box
                  boxSize="8"
                  rounded="lg"
                  bg="catalist.brand.100"
                  color="catalist.brand.700"
                  display="flex"
                  alignItems="center"
                  justifyContent="center"
                  fontWeight="bold"
                  fontSize="sm"
                  flexShrink="0"
                >
                  {indice + 1}
                </Box>
                <Box>
                  <HStack gap="2" mb="1">
                    <KeyRound size={14} />
                    <Text fontWeight="semibold" fontSize="sm">
                      {passo.titulo}
                    </Text>
                  </HStack>
                  <Text fontSize="sm" color="catalist.grey.600">
                    {passo.detalhe}
                  </Text>
                </Box>
              </HStack>
            ))}
          </VStack>
        </Secao>
      </Box>

      <Secao
        badge="Primeiro uso"
        titulo="Comandos iniciais"
        descricao="Valide a instalação e entre no modo interativo."
      >
        <VStack align="stretch" gap="3">
          {primeiroUso.map((item) => (
            <Box key={item.comando} p="4" rounded="xl" borderWidth="1px" bg="catalist.grey.0">
              <Code fontSize="sm" mb="2">
                {item.comando}
              </Code>
              <Text fontSize="sm" color="catalist.grey.600">
                {item.descricao}
              </Text>
            </Box>
          ))}
        </VStack>
      </Secao>

      <Box bg="catalist.grey.100" borderTopWidth="1px">
        <Secao
          badge="Atalhos"
          titulo="Atalhos da TUI"
          descricao="Lista completa em F1 ou /ajuda. Personalize com atalhos.json."
        >
          <SimpleGrid columns={{ base: 1, sm: 2 }} gap="3">
            {atalhosPrincipais.map((item) => (
              <HStack
                key={item.tecla}
                justify="space-between"
                p="3"
                rounded="lg"
                borderWidth="1px"
                bg="catalist.grey.0"
              >
                <HStack gap="2">
                  <Keyboard size={14} />
                  <Text fontSize="sm">{item.acao}</Text>
                </HStack>
                <Badge variant="outline">{item.tecla}</Badge>
              </HStack>
            ))}
          </SimpleGrid>
        </Secao>
      </Box>
    </Box>
  )
}
