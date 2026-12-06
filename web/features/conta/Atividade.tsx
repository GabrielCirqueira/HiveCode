import { tokensHud } from '@/shared/tema/tokensHud'
import {
  CartaoTecnico,
  EstadoDeCarregamento,
  EstadoDeErro,
  EstadoVazio,
  EtiquetaDeStatus,
  TituloDeSecao,
} from '@/shared/ui'
import { formatarDataHora } from '@/shared/utils/formatarData'
import { useAuthStore } from '@/stores'
import { HStack, Text, VStack } from '@chakra-ui/react'
import { useQuery } from '@tanstack/react-query'
import { ShieldCheck } from 'lucide-react'
import { type EventoDeAtividade, listarAtividadeDeSeguranca } from './api'

function varianteDoEvento(tipo: string): 'gratis' | 'pago' | 'treina' | 'rapido' | 'info' {
  if (tipo === 'login_falha' || tipo === 'dispositivo_revogado' || tipo === 'chave_removida') {
    return 'treina'
  }
  if (tipo === 'chaves_entregues_dispositivo' || tipo === 'token_usado') {
    return 'rapido'
  }
  if (tipo === 'login_sucesso' || tipo === 'chave_criada' || tipo === 'chave_verificada') {
    return 'gratis'
  }
  return 'info'
}

export function Atividade() {
  const autenticado = useAuthStore((estado) => estado.autenticado)
  const { data, isLoading, isError, refetch } = useQuery<EventoDeAtividade[]>({
    queryKey: ['conta', 'atividade'],
    queryFn: listarAtividadeDeSeguranca,
    enabled: autenticado,
    staleTime: 30_000,
  })

  return (
    <VStack gap="5" align="stretch">
      <TituloDeSecao
        numero="02."
        titulo="Atividade de Segurança"
        subtitulo="Registro recente de entradas, chaves do cofre, pareamentos e entregas ao CLI."
      />

      {isLoading ? <EstadoDeCarregamento linhas={3} /> : null}

      {isError ? (
        <EstadoDeErro
          mensagem="Não foi possível carregar o histórico de atividade de segurança."
          aoTentarNovamente={() => refetch()}
        />
      ) : null}

      {!isLoading && !isError && (!data || data.length === 0) ? (
        <EstadoVazio
          titulo="Nenhuma atividade registrada"
          descricao="As ações de autenticação, cofre e dispositivos aparecerão aqui automaticamente."
          icone={<ShieldCheck size={28} />}
        />
      ) : null}

      {!isLoading && !isError && data && data.length > 0 ? (
        <VStack gap="2" align="stretch">
          {data.map((evento) => (
            <CartaoTecnico key={evento.uuid} py="3.5" px="4" interativo={false}>
              <HStack justify="space-between" wrap="wrap" gap="3">
                <VStack align="start" gap="1">
                  <HStack gap="2" wrap="wrap">
                    <EtiquetaDeStatus variante={varianteDoEvento(evento.tipo)}>
                      {evento.rotulo}
                    </EtiquetaDeStatus>
                    {evento.dispositivoNome ? (
                      <Text fontFamily="mono" fontSize="xs" color={tokensHud.textoSecundario}>
                        CLI: {evento.dispositivoNome}
                      </Text>
                    ) : null}
                  </HStack>
                  {evento.detalhe ? (
                    <Text fontSize="xs" color={tokensHud.textoSecundario}>
                      {evento.detalhe}
                    </Text>
                  ) : null}
                </VStack>

                <VStack align="end" gap="0.5">
                  <Text fontFamily="mono" fontSize="xs" color={tokensHud.textoPrincipal}>
                    {formatarDataHora(evento.ocorridoEm)}
                  </Text>
                  <Text fontFamily="mono" fontSize="xs" color={tokensHud.textoSuave}>
                    IP: {evento.ip}
                  </Text>
                </VStack>
              </HStack>
            </CartaoTecnico>
          ))}
        </VStack>
      ) : null}
    </VStack>
  )
}
