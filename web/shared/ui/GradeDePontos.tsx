import { tokensHud } from '@/shared/tema/tokensHud'
import { Box, type BoxProps } from '@chakra-ui/react'
import type { ReactNode } from 'react'

export interface PropriedadesGradeDePontos extends BoxProps {
  children: ReactNode
}

export function GradeDePontos({ children, ...rest }: PropriedadesGradeDePontos) {
  return (
    <Box
      position="relative"
      minH="100vh"
      bg={tokensHud.fundoPreto}
      color={tokensHud.textoPrincipal}
      backgroundImage="radial-gradient(circle at 50% 0%, var(--chakra-colors-hivecode-brand-950) 0%, transparent 45%), radial-gradient(var(--chakra-colors-hivecode-grey-900) 1px, transparent 1px)"
      backgroundSize="100% 100%, 24px 24px"
      {...rest}
    >
      {children}
    </Box>
  )
}
