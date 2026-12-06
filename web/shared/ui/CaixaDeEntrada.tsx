import { Box, type BoxProps } from '@chakra-ui/react'
import type { ReactNode } from 'react'

const CASCATA = {
  '& > *': {
    animationName: 'fade-in, slide-from-bottom',
    animationDuration: '0.5s',
    animationTimingFunction: 'ease-out',
    animationFillMode: 'both',
  },
  '& > *:nth-of-type(2)': { animationDelay: '70ms' },
  '& > *:nth-of-type(3)': { animationDelay: '140ms' },
  '& > *:nth-of-type(4)': { animationDelay: '210ms' },
  '& > *:nth-of-type(5)': { animationDelay: '280ms' },
  '& > *:nth-of-type(6)': { animationDelay: '350ms' },
  '@media (prefers-reduced-motion: reduce)': {
    '& > *': { animation: 'none' },
  },
} as const

export function CaixaDeEntrada({
  children,
  emCascata = false,
  ...rest
}: BoxProps & { children: ReactNode; emCascata?: boolean }) {
  return (
    <Box
      animationName={emCascata ? undefined : 'fade-in, slide-from-bottom'}
      animationDuration={emCascata ? undefined : '0.42s'}
      animationTimingFunction={emCascata ? undefined : 'ease-out'}
      animationFillMode={emCascata ? undefined : 'both'}
      css={emCascata ? CASCATA : undefined}
      style={{ ['--slide-from-bottom-distance' as string]: '14px' }}
      _motionReduce={emCascata ? undefined : { animation: 'none' }}
      {...rest}
    >
      {children}
    </Box>
  )
}
