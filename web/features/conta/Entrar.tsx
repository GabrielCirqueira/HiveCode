import { paletteToken } from '@/config/theme/theme'
import { useAuthStore } from '@/stores'
import { Box, Button, Container, Field, Heading, Input, Text, VStack } from '@chakra-ui/react'
import { type FormEvent, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useEntrar } from './hooks/useEntrar'

export function Component() {
  const autenticado = useAuthStore((estado) => estado.autenticado)
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const { mutate, isPending } = useEntrar()

  if (autenticado) {
    return <Navigate to="/app" replace />
  }

  function aoEnviar(evento: FormEvent) {
    evento.preventDefault()
    mutate({ email, senha })
  }

  return (
    <Container maxW="md" py="12">
      <Box
        p="8"
        borderWidth="1px"
        borderColor={paletteToken('grey', 800)}
        bg={paletteToken('grey', 950)}
      >
        <VStack gap="6" align="stretch">
          <VStack gap="2" align="start">
            <Heading as="h1" size="xl" color={paletteToken('grey', 50)}>
              ENTRAR NO HIVECODE
            </Heading>
            <Text fontSize="sm" color={paletteToken('grey', 400)}>
              Acesse seu cofre de chaves, pool de provedores e dispositivos CLI.
            </Text>
          </VStack>

          <Box as="form" onSubmit={aoEnviar}>
            <VStack gap="4" align="stretch">
              <Field.Root required>
                <Field.Label color={paletteToken('grey', 200)}>E-mail</Field.Label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="voce@exemplo.com"
                  autoComplete="email"
                  bg={paletteToken('grey', 900)}
                  borderColor={paletteToken('grey', 700)}
                  color={paletteToken('grey', 50)}
                />
              </Field.Root>

              <Field.Root required>
                <Field.Label color={paletteToken('grey', 200)}>Senha</Field.Label>
                <Input
                  type="password"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="Sua senha"
                  autoComplete="current-password"
                  bg={paletteToken('grey', 900)}
                  borderColor={paletteToken('grey', 700)}
                  color={paletteToken('grey', 50)}
                />
              </Field.Root>

              <Button type="submit" colorPalette="brand" loading={isPending} width="full" mt="2">
                Entrar
              </Button>
            </VStack>
          </Box>

          <Text fontSize="sm" color={paletteToken('grey', 400)} textAlign="center">
            Ainda não tem conta?{' '}
            <Text asChild color={paletteToken('brand', 400)} fontWeight="semibold">
              <Link to="/cadastrar">Criar conta grátis</Link>
            </Text>
          </Text>
        </VStack>
      </Box>
    </Container>
  )
}
