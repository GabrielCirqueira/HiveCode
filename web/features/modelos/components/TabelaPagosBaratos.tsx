import type { ProvedorCatalogo } from '@/features/modelos/types'
import { tokensHud } from '@/shared/tema/tokensHud'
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
      <PainelHud borderColor={tokensHud.alertaBorda} p="4">
        <Text fontSize="sm" color={tokensHud.alertaTexto}>
          Aviso de privacidade e envio: ao usar provedores pagos ou gratuitos em nuvem, os trechos
          de código necessários para cada pedido são enviados aos servidores da plataforma
          escolhida.
        </Text>
      </PainelHud>

      <Box
        overflowX="auto"
        bg={tokensHud.superficieBase}
        borderWidth="1px"
        borderColor={tokensHud.bordaFina}
      >
        <Table.Root size="sm">
          <Table.Header>
            <Table.Row bg={tokensHud.superficieElevada}>
              <Table.ColumnHeader color={tokensHud.textoPrincipal}>Provedor</Table.ColumnHeader>
              <Table.ColumnHeader color={tokensHud.textoPrincipal}>Modelo</Table.ColumnHeader>
              <Table.ColumnHeader color={tokensHud.textoPrincipal}>Entrada / 1M</Table.ColumnHeader>
              <Table.ColumnHeader color={tokensHud.textoPrincipal}>Saída / 1M</Table.ColumnHeader>
              <Table.ColumnHeader color={tokensHud.textoPrincipal}>Contexto</Table.ColumnHeader>
              <Table.ColumnHeader color={tokensHud.textoPrincipal}>Privacidade</Table.ColumnHeader>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {linhas.map(({ provedor, modelo }) => (
              <Table.Row key={`${provedor.slug}-${modelo.idDoModelo}`}>
                <Table.Cell color={tokensHud.textoPrincipal} fontWeight="semibold">
                  {provedor.nome}
                </Table.Cell>
                <Table.Cell fontFamily="mono" fontSize="xs" color={tokensHud.textoSecundario}>
                  {modelo.nome}
                </Table.Cell>
                <Table.Cell fontFamily="mono" fontSize="xs" color={tokensHud.destaque}>
                  {formatarPreco(modelo.precoEntradaPorMilhao)}
                </Table.Cell>
                <Table.Cell fontFamily="mono" fontSize="xs" color={tokensHud.destaque}>
                  {formatarPreco(modelo.precoSaidaPorMilhao)}
                </Table.Cell>
                <Table.Cell fontFamily="mono" fontSize="xs" color={tokensHud.textoSecundario}>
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
