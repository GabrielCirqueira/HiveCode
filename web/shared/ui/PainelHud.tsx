import { Box, type BoxProps } from '@chakra-ui/react'
import type { ReactNode } from 'react'

export interface PropriedadesPainelHud extends BoxProps {
  children: ReactNode
  destaqueSuperior?: boolean
}

export function PainelHud({ children, destaqueSuperior = true, ...rest }: PropriedadesPainelHud) {
  return (
    <Box
      position="relative"
      bg={'hivecode.grey.975'}
      borderWidth="1px"
      borderColor={'hivecode.grey.800'}
      p="6"
      overflow="hidden"
      {...rest}
    >
      {destaqueSuperior ? (
        <Box
          position="absolute"
          top="0"
          left="0"
          right="0"
          h="2px"
          bgGradient="to-r"
          gradientFrom="transparent"
          gradientVia={'hivecode.brand.200'}
          gradientTo="transparent"
          pointerEvents="none"
        />
      ) : null}
      <Box
        position="absolute"
        top="0"
        left="0"
        w="12px"
        h="12px"
        borderTopWidth="2px"
        borderLeftWidth="2px"
        borderColor={'hivecode.brand.200'}
        pointerEvents="none"
      />
      <Box
        position="absolute"
        top="0"
        right="0"
        w="12px"
        h="12px"
        borderTopWidth="2px"
        borderRightWidth="2px"
        borderColor={'hivecode.brand.200'}
        pointerEvents="none"
      />
      <Box
        position="absolute"
        bottom="0"
        left="0"
        w="12px"
        h="12px"
        borderBottomWidth="2px"
        borderLeftWidth="2px"
        borderColor={'hivecode.brand.200'}
        pointerEvents="none"
      />
      <Box
        position="absolute"
        bottom="0"
        right="0"
        w="12px"
        h="12px"
        borderBottomWidth="2px"
        borderRightWidth="2px"
        borderColor={'hivecode.brand.200'}
        pointerEvents="none"
      />
      {children}
    </Box>
  )
}
