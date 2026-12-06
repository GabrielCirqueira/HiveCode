import { BotaoCortado } from '@/shared/ui'
import {
  Box,
  CloseButton,
  Dialog,
  Field,
  Input,
  Portal,
  Tabs,
  Text,
  VStack,
} from '@chakra-ui/react'
import { type FormEvent, useState } from 'react'
import type { AbaDeConta } from './hooks/useAbrirConta'
import { useCadastrar } from './hooks/useCadastrar'
import { useEntrar } from './hooks/useEntrar'

const TAMANHO_MINIMO_SENHA = 10

const CAMPO = {
  bg: 'hivecode.grey.900',
  borderColor: 'hivecode.grey.700',
  color: 'hivecode.grey.50',
  borderRadius: '0',
  transition: 'border-color 180ms ease',
  _hover: { borderColor: 'hivecode.grey.500' },
  _focusVisible: { borderColor: 'hivecode.brand.200', outlineColor: 'hivecode.brand.200' },
} as const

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
          >
            <Dialog.Header>
              <Dialog.Title fontFamily="heading" letterSpacing="wider" textTransform="uppercase">
                {aba === 'entrar' ? 'Entrar no Hivecode' : 'Criar conta'}
              </Dialog.Title>
            </Dialog.Header>
            <Dialog.Body pb="6">
              <Tabs.Root
                value={aba}
                onValueChange={(detalhes) => aoTrocarAba(detalhes.value as AbaDeConta)}
                colorPalette="brand"
                variant="line"
                lazyMount
                unmountOnExit
              >
                <Tabs.List>
                  <Tabs.Trigger value="entrar">Entrar</Tabs.Trigger>
                  <Tabs.Trigger value="criar">Criar conta</Tabs.Trigger>
                </Tabs.List>
                <Tabs.Content value="entrar">
                  <Box animationName="fade-in" animationDuration="0.28s">
                    <FormularioEntrar />
                  </Box>
                </Tabs.Content>
                <Tabs.Content value="criar">
                  <Box animationName="fade-in" animationDuration="0.28s">
                    <FormularioCriar />
                  </Box>
                </Tabs.Content>
              </Tabs.Root>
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
    <VStack as="form" gap="4" align="stretch" pt="4" onSubmit={aoEnviar}>
      <Text fontSize="sm" color="hivecode.grey.400">
        Acesse o cofre, o pool e os dispositivos do CLI.
      </Text>
      <Field.Root required>
        <Field.Label color="hivecode.grey.200">E-mail</Field.Label>
        <Input
          type="email"
          value={email}
          onChange={(evento) => setEmail(evento.target.value)}
          autoComplete="email"
          autoFocus
          {...CAMPO}
        />
      </Field.Root>
      <Field.Root required>
        <Field.Label color="hivecode.grey.200">Senha</Field.Label>
        <Input
          type="password"
          value={senha}
          onChange={(evento) => setSenha(evento.target.value)}
          autoComplete="current-password"
          {...CAMPO}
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
    <VStack as="form" gap="4" align="stretch" pt="4" onSubmit={aoEnviar}>
      <Text fontSize="sm" color="hivecode.grey.400">
        Centralize as chaves e sincronize com o CLI.
      </Text>
      <Field.Root required>
        <Field.Label color="hivecode.grey.200">Nome</Field.Label>
        <Input
          type="text"
          value={nome}
          onChange={(evento) => setNome(evento.target.value)}
          autoComplete="name"
          {...CAMPO}
        />
      </Field.Root>
      <Field.Root required>
        <Field.Label color="hivecode.grey.200">E-mail</Field.Label>
        <Input
          type="email"
          value={email}
          onChange={(evento) => setEmail(evento.target.value)}
          autoComplete="email"
          {...CAMPO}
        />
      </Field.Root>
      <Field.Root required invalid={Boolean(erroLocal)}>
        <Field.Label color="hivecode.grey.200">Senha</Field.Label>
        <Input
          type="password"
          value={senha}
          onChange={(evento) => setSenha(evento.target.value)}
          autoComplete="new-password"
          {...CAMPO}
        />
        {erroLocal ? <Field.ErrorText>{erroLocal}</Field.ErrorText> : null}
      </Field.Root>
      <BotaoCortado type="submit" variante="primario" loading={isPending} mt="1">
        Criar conta
      </BotaoCortado>
    </VStack>
  )
}
