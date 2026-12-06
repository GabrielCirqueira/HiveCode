import { paletteToken } from '@/config/theme/theme'
import { useAuthStore } from '@/stores'
import { Box, Button, Container, Field, Heading, Input, Text, VStack } from '@chakra-ui/react'
import { type FormEvent, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useCadastrar } from './hooks/useCadastrar'

const TAMANHO_MINIMO_SENHA = 10

export function Component() {
  const autenticado = useAuthStore((estado) => estado.autenticado)
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erroLocal, setErroLocal] = useState<string | null>(null)
  const { mutate, isPending } = useCadastrar()

  if (autenticado) {
    return <Navigate to="/app" replace />
  }

  function aoEnviar(evento: FormEvent) {
    evento.preventDefault()
    if (senha.length < TAMANHO_MINIMO_SENHA) {
      setErroLocal(`A senha precisa ter pelo menos ${TAMANHO_MINIMO_SENHA} caracteres.`)
      return
    }
    setErroLocal(null)
    mutate({ nome, email, senha })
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
              CRIAR CONTA
            </Heading>
            <Text fontSize="sm" color={paletteToken('grey', 400)}>
              Configure suas chaves de IA uma vez e sincronize com o Hivecode CLI.
            </Text>
          </VStack>

          <Box as="form" onSubmit={aoEnviar}>
            <VStack gap="4" align="stretch">
              <Field.Root required>
                <Field.Label color={paletteToken('grey', 200)}>Nome</Field.Label>
                <Input
                  type="text"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Seu nome"
                  autoComplete="name"
                  bg={paletteToken('grey', 900)}
                  borderColor={paletteToken('grey', 700)}
                  color={paletteToken('grey', 50)}
                />
              </Field.Root>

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

              <Field.Root required invalid={Boolean(erroLocal)}>
                <Field.Label color={paletteToken('grey', 200)}>Senha</Field.Label>
                <Input
                  type="password"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="Mínimo 10 caracteres"
                  autoComplete="new-password"
                  bg={paletteToken('grey', 900)}
                  borderColor={paletteToken('grey', 700)}
                  color={paletteToken('grey', 50)}
                />
                {erroLocal ? <Field.ErrorText>{erroLocal}</Field.ErrorText> : null}
              </Field.Root>

              <Button type="submit" colorPalette="brand" loading={isPending} width="full" mt="2">
                Criar conta
              </Button>
            </VStack>
          </Box>

          <Text fontSize="sm" color={paletteToken('grey', 400)} textAlign="center">
            Já tem uma conta?{' '}
            <Text asChild color={paletteToken('brand', 400)} fontWeight="semibold">
              <Link to="/entrar">Entrar</Link>
            </Text>
          </Text>
        </VStack>
      </Box>
    </Container>
  )
}
