import { tokensHud } from '@/shared/tema/tokensHud'
import { Box, type BoxProps } from '@chakra-ui/react'
import type { ReactNode } from 'react'

export interface PropriedadesCartaoTecnico extends BoxProps {
  children: ReactNode
  interativo?: boolean
}

export function CartaoTecnico({ children, interativo = true, ...rest }: PropriedadesCartaoTecnico) {
  return (
    <Box
      bg={tokensHud.superficieBase}
      borderWidth="1px"
      borderColor={tokensHud.bordaFina}
      p="5"
      transition={interativo ? 'border-color 160ms ease, background-color 160ms ease' : undefined}
      _hover={
        interativo
          ? { borderColor: tokensHud.bordaDestaque, bg: tokensHud.superficieElevada }
          : undefined
      }
      _motionReduce={{ transition: 'none' }}
      {...rest}
    >
      {children}
    </Box>
  )
}
