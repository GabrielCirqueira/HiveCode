import { EtiquetaDeStatus } from '@/shared/ui'
import { Box, Button, HStack, Text } from '@chakra-ui/react'
import { Link } from 'react-router-dom'
import type { SessaoListada } from '../types'

function duracao(segundos: number): string {
  const minutos = Math.floor(segundos / 60)
  if (minutos < 1) {
    return `${segundos}s`
  }
  return `${minutos} min`
}

export function LinhaDaSessao({
  sessao,
  confirmando,
  excluindo,
  aoPedirExclusao,
  aoConfirmar,
  aoCancelar,
}: {
  sessao: SessaoListada
  confirmando: boolean
  excluindo: boolean
  aoPedirExclusao: () => void
  aoConfirmar: () => void
  aoCancelar: () => void
}) {
  return (
    <Box borderWidth="1px" borderRadius="md" p="4">
      <HStack justify="space-between" wrap="wrap" gap="3">
        <Box>
          <Text asChild fontWeight="semibold">
            <Link to={`/app/sessoes/${sessao.uuid}`}>{sessao.titulo}</Link>
          </Text>
          <Text fontSize="sm" color="fg.muted">
            {sessao.projeto ?? 'sem projeto'} · {sessao.dispositivo} ·{' '}
            {duracao(sessao.duracaoSegundos)} · {sessao.provedores.join(', ') || 'sem provedor'}
          </Text>
          <Text fontSize="sm">
            {sessao.mensagens} mensagens · {sessao.ferramentas} ferramentas · {sessao.tokens} tokens
          </Text>
        </Box>
        <HStack>
          {sessao.temErro ? <EtiquetaDeStatus variante="treina">tem erro</EtiquetaDeStatus> : null}
          {sessao.aoVivo ? <EtiquetaDeStatus variante="rapido">ao vivo</EtiquetaDeStatus> : null}
          {confirmando ? (
            <>
              <Button size="sm" colorPalette="red" loading={excluindo} onClick={aoConfirmar}>
                Apagar de vez
              </Button>
              <Button size="sm" variant="ghost" onClick={aoCancelar}>
                Cancelar
              </Button>
            </>
          ) : (
            <Button size="sm" variant="outline" onClick={aoPedirExclusao}>
              Excluir
            </Button>
          )}
        </HStack>
      </HStack>
      {confirmando ? (
        <Text fontSize="sm" mt="2">
          A exclusão é definitiva. Os eventos desta sessão saem da web.
        </Text>
      ) : null}
    </Box>
  )
}
