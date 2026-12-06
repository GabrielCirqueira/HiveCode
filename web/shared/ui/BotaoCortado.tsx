import { tokensHud } from '@/shared/tema/tokensHud'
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

  const bg = primario
    ? tokensHud.destaque
    : perigo
      ? tokensHud.perigoFundo
      : tokensHud.superficieElevada
  const color = primario
    ? tokensHud.destaqueTextoSobreFundo
    : perigo
      ? tokensHud.perigoTexto
      : tokensHud.textoPrincipal
  const borderColor = primario
    ? tokensHud.destaque
    : perigo
      ? tokensHud.perigoBorda
      : tokensHud.bordaDestaque
  const hoverBg = primario
    ? tokensHud.destaqueHover
    : perigo
      ? tokensHud.perigoBorda
      : tokensHud.destaqueFundoSuave

  return (
    <Button
      bg={bg}
      color={color}
      borderWidth="1px"
      borderColor={borderColor}
      borderRadius="0"
      clipPath={tokensHud.clipBotaoCortado}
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
