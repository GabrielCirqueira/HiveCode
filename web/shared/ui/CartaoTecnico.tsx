import { Box, type BoxProps } from '@chakra-ui/react'
import type { ReactNode } from 'react'

export interface PropriedadesCartaoTecnico extends BoxProps {
  children: ReactNode
  interativo?: boolean
}

export function CartaoTecnico({ children, interativo = true, ...rest }: PropriedadesCartaoTecnico) {
  return (
    <Box
      bg={'hivecode.grey.975'}
      borderWidth="1px"
      borderColor={'hivecode.grey.800'}
      p="5"
      transition={
        interativo
          ? 'border-color 200ms ease, background-color 200ms ease, transform 200ms ease'
          : undefined
      }
      _hover={
        interativo
          ? {
              borderColor: 'hivecode.brand.400',
              bg: 'hivecode.grey.950',
              transform: 'translateY(-3px)',
            }
          : undefined
      }
      _motionReduce={{ transition: 'none' }}
      {...rest}
    >
      {children}
    </Box>
  )
}
