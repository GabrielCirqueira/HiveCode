import { Button, type ButtonProps } from '@chakra-ui/react'
import type { ReactNode } from 'react'

export interface PropriedadesBotaoCortado extends Omit<ButtonProps, 'variant'> {
  variante?: 'primario' | 'fantasma' | 'perigo'
  children: ReactNode
}

export function BotaoCortado({
  variante = 'primario',
  children,
  ...rest
}: PropriedadesBotaoCortado) {
  const primario = variante === 'primario'
  const perigo = variante === 'perigo'

  const bg = primario ? 'hivecode.brand.200' : perigo ? 'hivecode.red.950' : 'hivecode.grey.950'
  const color = primario ? 'hivecode.grey.1000' : perigo ? 'hivecode.red.200' : 'hivecode.grey.50'
  const borderColor = primario
    ? 'hivecode.brand.200'
    : perigo
      ? 'hivecode.red.700'
      : 'hivecode.brand.400'
  const hoverBg = primario
    ? 'hivecode.brand.100'
    : perigo
      ? 'hivecode.red.700'
      : 'hivecode.brand.950'

  return (
    <Button
      bg={bg}
      color={color}
      borderWidth="1px"
      borderColor={borderColor}
      borderRadius="0"
      clipPath={
        'polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 12px 100%, 0 calc(100% - 12px))'
      }
      fontFamily="heading"
      fontWeight="bold"
      letterSpacing="wider"
      textTransform="uppercase"
      px="6"
      transition="all 160ms ease"
      _hover={{ bg: hoverBg, transform: 'translateY(-1px)' }}
      _motionReduce={{ transition: 'none', _hover: { transform: 'none' } }}
      {...rest}
    >
      {children}
    </Button>
  )
}
