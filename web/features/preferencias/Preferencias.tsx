import { api } from '@/config/api'
import type { RespostaApi } from '@/shared/types/api'
import { EstadoDeCarregamento, EstadoDeErro, TituloDeSecao } from '@/shared/ui'
import { toast } from '@/shared/ui/toaster'
import { useAuthStore } from '@/stores'
import { Button, Container, Input, NativeSelect, Text, VStack } from '@chakra-ui/react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

type Preferencias = {
  verificacaoQuando?: 'apos_editar' | 'nunca'
  limiteDePassos?: number
  idioma?: 'pt' | 'en'
  sincronizarSessoes?: boolean
  relatorioExcluir?: string[]
  aprovacaoDeLeitura?: 'perguntar' | 'sempre' | 'nunca'
}

function usePreferencias() {
  const autenticado = useAuthStore((estado) => estado.autenticado)
  return useQuery({
    queryKey: ['preferencias'],
    queryFn: async () => {
      const { data } = await api.get<RespostaApi<Preferencias>>('/api/v1/preferencias')
      return data.data
    },
    enabled: autenticado,
  })
}

function Formulario(props: {
  atual: Preferencias
  aoMudar: (parcial: Preferencias) => void
  aoSalvar: () => void
  salvando: boolean
}) {
  const { atual, aoMudar } = props
  return (
    <VStack align="stretch" gap="4">
      <TituloDeSecao numero="01" titulo="Preferências do CLI" />
      <Text>Caminhos locais e segredos ficam só na máquina.</Text>
      <NativeSelect.Root>
        <NativeSelect.Field
          value={atual.verificacaoQuando ?? ''}
          onChange={(evento) =>
            aoMudar({
              verificacaoQuando:
                evento.target.value === ''
                  ? undefined
                  : (evento.target.value as Preferencias['verificacaoQuando']),
            })
          }
        >
          <option value="">Verificação: padrão</option>
          <option value="apos_editar">Verificar depois de editar</option>
          <option value="nunca">Não verificar</option>
        </NativeSelect.Field>
      </NativeSelect.Root>
      <Input
        placeholder="Limite de passos"
        value={atual.limiteDePassos ?? ''}
        onChange={(evento) =>
          aoMudar({
            limiteDePassos: evento.target.value ? Number(evento.target.value) : undefined,
          })
        }
      />
      <NativeSelect.Root>
        <NativeSelect.Field
          value={atual.idioma ?? ''}
          onChange={(evento) =>
            aoMudar({
              idioma:
                evento.target.value === ''
                  ? undefined
                  : (evento.target.value as Preferencias['idioma']),
            })
          }
        >
          <option value="">Idioma: padrão</option>
          <option value="pt">Português</option>
          <option value="en">English</option>
        </NativeSelect.Field>
      </NativeSelect.Root>
      <NativeSelect.Root>
        <NativeSelect.Field
          value={
            atual.sincronizarSessoes === undefined ? '' : atual.sincronizarSessoes ? 'on' : 'off'
          }
          onChange={(evento) =>
            aoMudar({
              sincronizarSessoes:
                evento.target.value === '' ? undefined : evento.target.value === 'on',
            })
          }
        >
          <option value="">Sincronizar sessões: padrão</option>
          <option value="on">Sincronizar sessões</option>
          <option value="off">Não sincronizar sessões</option>
        </NativeSelect.Field>
      </NativeSelect.Root>
      <Input
        placeholder="Excluir do relatório, separados por vírgula"
        value={(atual.relatorioExcluir ?? []).join(', ')}
        onChange={(evento) =>
          aoMudar({
            relatorioExcluir: evento.target.value
              .split(',')
              .map((item) => item.trim())
              .filter(Boolean),
          })
        }
      />
      <NativeSelect.Root>
        <NativeSelect.Field
          value={atual.aprovacaoDeLeitura ?? ''}
          onChange={(evento) =>
            aoMudar({
              aprovacaoDeLeitura:
                evento.target.value === ''
                  ? undefined
                  : (evento.target.value as Preferencias['aprovacaoDeLeitura']),
            })
          }
        >
          <option value="">Leitura de comandos: perguntar</option>
          <option value="perguntar">Perguntar</option>
          <option value="sempre">Sempre aprovar</option>
          <option value="nunca">Nunca aprovar sozinho</option>
        </NativeSelect.Field>
      </NativeSelect.Root>
      <Button onClick={props.aoSalvar} loading={props.salvando}>
        Salvar
      </Button>
    </VStack>
  )
}

export function Component() {
  const consulta = usePreferencias()
  const cliente = useQueryClient()
  const [rascunho, setRascunho] = useState<Preferencias>({})
  const atual = { ...consulta.data, ...rascunho }
  const salvar = useMutation({
    mutationFn: async () => {
      const { data } = await api.put<RespostaApi<Preferencias>>('/api/v1/preferencias', atual)
      return data.data
    },
    onSuccess: async (dados) => {
      setRascunho({})
      await cliente.setQueryData(['preferencias'], dados)
      toast.success('Preferências salvas. O CLI recebe na próxima sincronização.')
    },
    onError: () => toast.danger('Não foi possível salvar as preferências.'),
  })

  if (consulta.isLoading) {
    return <EstadoDeCarregamento />
  }
  if (consulta.isError) {
    return <EstadoDeErro mensagem="Não foi possível carregar as preferências." />
  }

  return (
    <Container maxW="3xl" px="0">
      <Formulario
        atual={atual}
        salvando={salvar.isPending}
        aoSalvar={() => salvar.mutate()}
        aoMudar={(parcial) => setRascunho({ ...rascunho, ...parcial })}
      />
    </Container>
  )
}
