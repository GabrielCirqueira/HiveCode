import { tokensHud } from '@/shared/tema/tokensHud'
import { Badge, type BadgeProps } from '@chakra-ui/react'
import type { ReactNode } from 'react'

export type VarianteEtiquetaDeStatus = 'gratis' | 'pago' | 'treina' | 'rapido' | 'info'

export interface PropriedadesEtiquetaDeStatus extends Omit<BadgeProps, 'variant'> {
  variante: VarianteEtiquetaDeStatus
  children: ReactNode
}

const ESTILOS_POR_VARIANTE: Record<
  VarianteEtiquetaDeStatus,
  { bg: string; color: string; borderColor: string }
> = {
  gratis: {
    bg: tokensHud.sucessoFundo,
    color: tokensHud.sucessoTexto,
    borderColor: tokensHud.sucessoBorda,
  },
  pago: {
    bg: tokensHud.alertaFundo,
    color: tokensHud.alertaTexto,
    borderColor: tokensHud.alertaBorda,
  },
  treina: {
    bg: tokensHud.perigoFundo,
    color: tokensHud.perigoTexto,
    borderColor: tokensHud.perigoBorda,
  },
  rapido: {
    bg: tokensHud.destaqueFundoSuave,
    color: tokensHud.destaque,
    borderColor: tokensHud.bordaDestaque,
  },
  info: {
    bg: tokensHud.superficieElevada,
    color: tokensHud.textoSecundario,
    borderColor: tokensHud.bordaFina,
  },
}

export function EtiquetaDeStatus({ variante, children, ...rest }: PropriedadesEtiquetaDeStatus) {
  const estilo = ESTILOS_POR_VARIANTE[variante]

  return (
    <Badge
      bg={estilo.bg}
      color={estilo.color}
      borderWidth="1px"
      borderColor={estilo.borderColor}
      borderRadius="0"
      px="2.5"
      py="0.5"
      fontFamily="mono"
      fontSize="xs"
      fontWeight="semibold"
      textTransform="uppercase"
      letterSpacing="wider"
      {...rest}
    >
      {children}
    </Badge>
  )
}
