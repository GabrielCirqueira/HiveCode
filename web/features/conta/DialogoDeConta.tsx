import { BotaoCortado } from '@/shared/ui'
import {
  Box,
  Button,
  CloseButton,
  Dialog,
  Field,
  HStack,
  Input,
  type InputProps,
  Portal,
  Text,
  VStack,
} from '@chakra-ui/react'
import { type FormEvent, useState } from 'react'
import type { AbaDeConta } from './hooks/useAbrirConta'
import { useCadastrar } from './hooks/useCadastrar'
import { useEntrar } from './hooks/useEntrar'

const TAMANHO_MINIMO_SENHA = 10

const ABAS: { id: AbaDeConta; rotulo: string }[] = [
  { id: 'entrar', rotulo: 'Entrar' },
  { id: 'criar', rotulo: 'Criar conta' },
]

function CampoDeConta(props: InputProps) {
  return (
    <Input
      bg="hivecode.grey.900"
      borderColor="hivecode.grey.700"
      color="hivecode.grey.50"
      borderRadius="0"
      transition="border-color 180ms ease"
      _hover={{ borderColor: 'hivecode.grey.500' }}
      _focusVisible={{ borderColor: 'hivecode.brand.200', outlineColor: 'hivecode.brand.200' }}
      _placeholder={{ color: 'hivecode.grey.500' }}
      css={{
        '&:-webkit-autofill, &:-webkit-autofill:hover, &:-webkit-autofill:focus': {
          WebkitBoxShadow: '0 0 0 1000px var(--chakra-colors-hivecode-grey-900) inset',
          WebkitTextFillColor: 'var(--chakra-colors-hivecode-grey-50)',
          caretColor: 'var(--chakra-colors-hivecode-grey-50)',
        },
      }}
      {...props}
    />
  )
}

interface PropriedadesDialogoDeConta {
  aberto: boolean
  aba: AbaDeConta
  aoFechar: () => void
  aoTrocarAba: (aba: AbaDeConta) => void
}

export function DialogoDeConta({ aberto, aba, aoFechar, aoTrocarAba }: PropriedadesDialogoDeConta) {
  return (
    <Dialog.Root
      open={aberto}
      onOpenChange={(detalhes) => {
        if (!detalhes.open) aoFechar()
      }}
      placement="center"
      motionPreset="scale"
      lazyMount
      unmountOnExit
    >
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content
            bg="hivecode.grey.975"
            color="hivecode.grey.50"
            borderWidth="1px"
            borderColor="hivecode.brand.400"
            borderRadius="0"
            mx="4"
            maxW="md"
          >
            <Dialog.Header>
              <Dialog.Title fontFamily="heading" letterSpacing="wider" textTransform="uppercase">
                {aba === 'entrar' ? 'Entrar no Hivecode' : 'Criar conta'}
              </Dialog.Title>
            </Dialog.Header>
            <Dialog.Body pb="6">
              <HStack gap="0" borderBottomWidth="1px" borderColor="hivecode.grey.800">
                {ABAS.map((item) => {
                  const ativa = aba === item.id
                  return (
                    <Button
                      key={item.id}
                      flex="1"
                      variant="ghost"
                      borderRadius="0"
                      fontFamily="heading"
                      letterSpacing="wide"
                      textTransform="uppercase"
                      color={ativa ? 'hivecode.brand.200' : 'hivecode.grey.400'}
                      borderWidth="0"
                      borderBottomWidth="2px"
                      borderColor={ativa ? 'hivecode.brand.200' : 'transparent'}
                      mb="-1px"
                      outline="none"
                      transition="color 180ms ease, border-color 180ms ease"
                      _hover={{
                        color: ativa ? 'hivecode.brand.100' : 'hivecode.grey.50',
                        bg: 'transparent',
                      }}
                      _focusVisible={{ outline: 'none', boxShadow: 'none' }}
                      onClick={() => aoTrocarAba(item.id)}
                    >
                      {item.rotulo}
                    </Button>
                  )
                })}
              </HStack>
              <Box key={aba} animationName="fade-in" animationDuration="0.28s" pt="4">
                {aba === 'entrar' ? <FormularioEntrar /> : <FormularioCriar />}
              </Box>
            </Dialog.Body>
            <Dialog.CloseTrigger asChild>
              <CloseButton color="hivecode.grey.300" />
            </Dialog.CloseTrigger>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}

function FormularioEntrar() {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const { mutate, isPending } = useEntrar()

  function aoEnviar(evento: FormEvent) {
    evento.preventDefault()
    mutate({ email, senha })
  }

  return (
    <VStack as="form" gap="4" align="stretch" onSubmit={aoEnviar}>
      <Text fontSize="sm" color="hivecode.grey.400">
        Acesse o cofre, o pool e os dispositivos do CLI.
      </Text>
      <Field.Root required>
        <Field.Label color="hivecode.grey.200">E-mail</Field.Label>
        <CampoDeConta
          type="email"
          value={email}
          onChange={(evento) => setEmail(evento.target.value)}
          autoComplete="email"
          autoFocus
        />
      </Field.Root>
      <Field.Root required>
        <Field.Label color="hivecode.grey.200">Senha</Field.Label>
        <CampoDeConta
          type="password"
          value={senha}
          onChange={(evento) => setSenha(evento.target.value)}
          autoComplete="current-password"
        />
      </Field.Root>
      <BotaoCortado type="submit" variante="primario" loading={isPending} mt="1">
        Entrar
      </BotaoCortado>
    </VStack>
  )
}

function FormularioCriar() {
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erroLocal, setErroLocal] = useState<string | null>(null)
  const { mutate, isPending } = useCadastrar()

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
    <VStack as="form" gap="4" align="stretch" onSubmit={aoEnviar}>
      <Text fontSize="sm" color="hivecode.grey.400">
        Centralize as chaves e sincronize com o CLI.
      </Text>
      <Field.Root required>
        <Field.Label color="hivecode.grey.200">Nome</Field.Label>
        <CampoDeConta
          type="text"
          value={nome}
          onChange={(evento) => setNome(evento.target.value)}
          autoComplete="name"
        />
      </Field.Root>
      <Field.Root required>
        <Field.Label color="hivecode.grey.200">E-mail</Field.Label>
        <CampoDeConta
          type="email"
          value={email}
          onChange={(evento) => setEmail(evento.target.value)}
          autoComplete="email"
        />
      </Field.Root>
      <Field.Root required invalid={Boolean(erroLocal)}>
        <Field.Label color="hivecode.grey.200">Senha</Field.Label>
        <CampoDeConta
          type="password"
          value={senha}
          onChange={(evento) => setSenha(evento.target.value)}
          autoComplete="new-password"
        />
        {erroLocal ? <Field.ErrorText>{erroLocal}</Field.ErrorText> : null}
      </Field.Root>
      <BotaoCortado type="submit" variante="primario" loading={isPending} mt="1">
        Criar conta
      </BotaoCortado>
    </VStack>
  )
}
