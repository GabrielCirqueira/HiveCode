import { api } from '@/config/api'
import type { RespostaApi } from '@/shared/types/api'
import { EstadoDeCarregamento, EstadoDeErro, EstadoVazio, TituloDeSecao } from '@/shared/ui'
import { useAuthStore } from '@/stores'
import { Button, Container, HStack, Text, VStack } from '@chakra-ui/react'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'

type Provedor = {
  provedor: string
  pedidos: number
  falhas: { '429': number; '400': number; '404': number; timeout: number }
  trocas: number
  mediaMs: number | null
  tokens: number
  ultimoErro: string | null
}

type Uso = {
  periodo: string
  provedores: Provedor[]
  recomendacoes: string[]
}

function useUso(periodo: string) {
  const autenticado = useAuthStore((estado) => estado.autenticado)
  return useQuery({
    queryKey: ['uso', periodo],
    queryFn: async () => {
      const { data } = await api.get<RespostaApi<Uso>>('/api/v1/uso', { params: { periodo } })
      return data.data
    },
    enabled: autenticado,
  })
}

export function Component() {
  const [periodo, setPeriodo] = useState('7d')
  const consulta = useUso(periodo)

  if (consulta.isLoading) {
    return <EstadoDeCarregamento />
  }
  if (consulta.isError || !consulta.data) {
    return <EstadoDeErro mensagem="Não foi possível carregar o uso." />
  }

  return (
    <Container maxW="6xl" px="0">
      <VStack gap="6" align="stretch">
        <TituloDeSecao numero="01." titulo="Uso e Cotas" />
        <HStack>
          {['24h', '7d', '30d'].map((item) => (
            <Button
              key={item}
              size="sm"
              variant={periodo === item ? 'solid' : 'outline'}
              onClick={() => setPeriodo(item)}
            >
              {item}
            </Button>
          ))}
          <Text asChild>
            <Link to="/app/pool">Meu pool</Link>
          </Text>
        </HStack>
        {consulta.data.recomendacoes.map((frase) => (
          <Text key={frase}>{frase}</Text>
        ))}
        {consulta.data.provedores.length === 0 ? (
          <EstadoVazio
            titulo="Sem métricas de uso sincronizadas"
            descricao="O acompanhamento de requisições e cotas por provedor será alimentado após o uso do CLI."
          />
        ) : (
          consulta.data.provedores.map((item) => (
            <VStack key={item.provedor} align="stretch" borderWidth="1px" borderRadius="md" p="4">
              <Text fontWeight="semibold">{item.provedor}</Text>
              <Text fontSize="sm">
                {item.pedidos} pedidos · {item.trocas} trocas · {item.tokens} tokens · último erro{' '}
                {item.ultimoErro ?? 'nenhum'}
              </Text>
              <Text fontSize="sm">
                429 {item.falhas['429']} · 400 {item.falhas['400']} · 404 {item.falhas['404']} ·
                tempo {item.falhas.timeout}
              </Text>
            </VStack>
          ))
        )}
      </VStack>
    </Container>
  )
}
