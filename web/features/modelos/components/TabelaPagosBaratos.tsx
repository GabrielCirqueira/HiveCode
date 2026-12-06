import type { ProvedorCatalogo } from '@/features/modelos/types'
import { EtiquetaDeStatus, PainelHud } from '@/shared/ui'
import { Box, Table, Text, VStack } from '@chakra-ui/react'

export interface PropriedadesTabelaPagosBaratos {
  provedores: ProvedorCatalogo[]
}

function formatarPreco(valor: number | null): string {
  if (valor === null) {
    return 'Sob consulta'
  }
  return `US$ ${valor.toFixed(2)}`
}

export function TabelaPagosBaratos({ provedores }: PropriedadesTabelaPagosBaratos) {
  const linhas = provedores.flatMap((provedor) =>
    provedor.modelos
      .filter(
        (modelo) =>
          !modelo.gratis || provedor.plano === 'pago' || provedor.plano === 'credito_inicial'
      )
      .map((modelo) => ({ provedor, modelo }))
  )

  return (
    <VStack align="stretch" gap="4">
      <PainelHud borderColor={'hivecode.yellow.600'} p="4">
        <Text fontSize="sm" color={'hivecode.yellow.200'}>
          Aviso de privacidade e envio: ao usar provedores pagos ou gratuitos em nuvem, os trechos
          de código necessários para cada pedido são enviados aos servidores da plataforma
          escolhida.
        </Text>
      </PainelHud>

      <Box
        overflowX="auto"
        bg={'hivecode.grey.975'}
        borderWidth="1px"
        borderColor={'hivecode.grey.800'}
      >
        <Table.Root size="sm">
          <Table.Header>
            <Table.Row bg={'hivecode.grey.950'}>
              <Table.ColumnHeader color={'hivecode.grey.50'}>Provedor</Table.ColumnHeader>
              <Table.ColumnHeader color={'hivecode.grey.50'}>Modelo</Table.ColumnHeader>
              <Table.ColumnHeader color={'hivecode.grey.50'}>Entrada / 1M</Table.ColumnHeader>
              <Table.ColumnHeader color={'hivecode.grey.50'}>Saída / 1M</Table.ColumnHeader>
              <Table.ColumnHeader color={'hivecode.grey.50'}>Contexto</Table.ColumnHeader>
              <Table.ColumnHeader color={'hivecode.grey.50'}>Privacidade</Table.ColumnHeader>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {linhas.map(({ provedor, modelo }) => (
              <Table.Row key={`${provedor.slug}-${modelo.idDoModelo}`}>
                <Table.Cell color={'hivecode.grey.50'} fontWeight="semibold">
                  {provedor.nome}
                </Table.Cell>
                <Table.Cell fontFamily="mono" fontSize="xs" color={'hivecode.grey.300'}>
                  {modelo.nome}
                </Table.Cell>
                <Table.Cell fontFamily="mono" fontSize="xs" color={'hivecode.cyan.200'}>
                  {formatarPreco(modelo.precoEntradaPorMilhao)}
                </Table.Cell>
                <Table.Cell fontFamily="mono" fontSize="xs" color={'hivecode.cyan.200'}>
                  {formatarPreco(modelo.precoSaidaPorMilhao)}
                </Table.Cell>
                <Table.Cell fontFamily="mono" fontSize="xs" color={'hivecode.grey.300'}>
                  {Math.round(modelo.contexto / 1000)}k
                </Table.Cell>
                <Table.Cell>
                  <EtiquetaDeStatus
                    variante={provedor.privacidade === 'nao_treina' ? 'gratis' : 'treina'}
                  >
                    {provedor.privacidade === 'nao_treina' ? 'Não treina' : 'Pode treinar'}
                  </EtiquetaDeStatus>
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Root>
      </Box>
    </VStack>
  )
}
