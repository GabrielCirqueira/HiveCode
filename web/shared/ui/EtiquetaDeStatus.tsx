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
    bg: 'hivecode.green.950',
    color: 'hivecode.green.200',
    borderColor: 'hivecode.green.700',
  },
  pago: {
    bg: 'hivecode.yellow.950',
    color: 'hivecode.yellow.200',
    borderColor: 'hivecode.yellow.600',
  },
  treina: {
    bg: 'hivecode.red.950',
    color: 'hivecode.red.200',
    borderColor: 'hivecode.red.700',
  },
  rapido: {
    bg: 'hivecode.cyan.950',
    color: 'hivecode.cyan.200',
    borderColor: 'hivecode.cyan.400',
  },
  info: {
    bg: 'hivecode.grey.950',
    color: 'hivecode.grey.300',
    borderColor: 'hivecode.grey.800',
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
