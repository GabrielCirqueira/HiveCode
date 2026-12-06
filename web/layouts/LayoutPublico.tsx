import { useUsuarioAtual } from '@/features/conta/hooks/useUsuarioAtual'
import { BotaoCortado, GradeDePontos } from '@/shared/ui'
import { useAuthStore } from '@/stores'
import {
  Box,
  Button,
  Center,
  Container,
  Flex,
  HStack,
  Spinner,
  Text,
  VStack,
} from '@chakra-ui/react'
import { Menu, X } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom'

const LINKS_PUBLICOS = [
  { rotulo: 'Início', destino: '/' },
  { rotulo: 'Modelos', destino: '/modelos' },
  { rotulo: 'CLI', destino: '/cli' },
] as const

const DESTINO_DO_PAINEL: Record<string, string> = {
  '/': '/app',
  '/modelos': '/app/modelos',
  '/cli': '/app/cli',
  '/hivecode': '/app/cli',
}

export function LayoutPublico() {
  const autenticado = useAuthStore((estado) => estado.autenticado)
  const inicializado = useAuthStore((estado) => estado.inicializado)
  const { isLoading } = useUsuarioAtual()
  const location = useLocation()
  const [menuAberto, setMenuAberto] = useState(false)
  const destinoDoPainel = DESTINO_DO_PAINEL[location.pathname]

  if (!inicializado || isLoading) {
    return (
      <Center minH="100vh" bg={'hivecode.grey.1000'}>
        <Spinner size="lg" color={'hivecode.cyan.200'} />
      </Center>
    )
  }

  if (autenticado && destinoDoPainel) {
    return <Navigate to={destinoDoPainel} replace />
  }

  return (
    <GradeDePontos display="flex" flexDirection="column">
      <Box
        as="header"
        position="sticky"
        top="0"
        zIndex="sticky"
        bg={'hivecode.grey.1000'}
        borderBottomWidth="1px"
        borderColor={'hivecode.grey.800'}
      >
        <Container maxW="6xl" py="3">
          <Flex align="center" justify="space-between" gap="4">
            <Text
              asChild
              fontFamily="mono"
              fontWeight="bold"
              fontSize="lg"
              letterSpacing="wider"
              color={'hivecode.cyan.200'}
            >
              <Link to="/">{'< HIVECODE />'}</Link>
            </Text>

            <HStack gap="6" display={{ base: 'none', md: 'flex' }}>
              {LINKS_PUBLICOS.map((item) => {
                const ativo = location.pathname === item.destino
                return (
                  <Text
                    key={item.destino}
                    asChild
                    fontFamily="heading"
                    fontSize="sm"
                    textTransform="uppercase"
                    letterSpacing="wider"
                    color={ativo ? 'hivecode.cyan.200' : 'hivecode.grey.300'}
                    _hover={{ color: 'hivecode.grey.50' }}
                  >
                    <Link to={item.destino}>{item.rotulo}</Link>
                  </Text>
                )
              })}
            </HStack>

            <HStack gap="3" display={{ base: 'none', md: 'flex' }}>
              {autenticado ? (
                <BotaoCortado asChild variante="primario" size="sm">
                  <Link to="/app">Abrir painel</Link>
                </BotaoCortado>
              ) : (
                <>
                  <BotaoCortado asChild variante="fantasma" size="sm">
                    <Link to="/entrar">Entrar</Link>
                  </BotaoCortado>
                  <BotaoCortado asChild variante="primario" size="sm">
                    <Link to="/cadastrar">Criar conta</Link>
                  </BotaoCortado>
                </>
              )}
            </HStack>

            <Button
              display={{ base: 'inline-flex', md: 'none' }}
              variant="ghost"
              size="sm"
              color={'hivecode.grey.50'}
              aria-label="Alternar menu de navegação"
              onClick={() => setMenuAberto((atual) => !atual)}
            >
              {menuAberto ? <X size={20} /> : <Menu size={20} />}
            </Button>
          </Flex>

          {menuAberto ? (
            <VStack
              display={{ base: 'flex', md: 'none' }}
              align="stretch"
              gap="3"
              pt="4"
              pb="2"
              borderTopWidth="1px"
              borderColor={'hivecode.grey.800'}
              mt="3"
            >
              {LINKS_PUBLICOS.map((item) => (
                <Text
                  key={item.destino}
                  asChild
                  fontFamily="heading"
                  fontSize="sm"
                  textTransform="uppercase"
                  color={
                    location.pathname === item.destino ? 'hivecode.cyan.200' : 'hivecode.grey.300'
                  }
                  onClick={() => setMenuAberto(false)}
                >
                  <Link to={item.destino}>{item.rotulo}</Link>
                </Text>
              ))}
              <HStack gap="2" pt="2">
                {autenticado ? (
                  <BotaoCortado
                    asChild
                    variante="primario"
                    size="sm"
                    w="full"
                    onClick={() => setMenuAberto(false)}
                  >
                    <Link to="/app">Abrir painel</Link>
                  </BotaoCortado>
                ) : (
                  <>
                    <BotaoCortado
                      asChild
                      variante="fantasma"
                      size="sm"
                      flex="1"
                      onClick={() => setMenuAberto(false)}
                    >
                      <Link to="/entrar">Entrar</Link>
                    </BotaoCortado>
                    <BotaoCortado
                      asChild
                      variante="primario"
                      size="sm"
                      flex="1"
                      onClick={() => setMenuAberto(false)}
                    >
                      <Link to="/cadastrar">Criar conta</Link>
                    </BotaoCortado>
                  </>
                )}
              </HStack>
            </VStack>
          ) : null}
        </Container>
      </Box>

      <Box as="main" flex="1">
        <Outlet />
      </Box>

      <Box
        as="footer"
        borderTopWidth="1px"
        borderColor={'hivecode.grey.800'}
        bg={'hivecode.grey.1000'}
      >
        <Container maxW="6xl" py="6">
          <Flex
            direction={{ base: 'column', sm: 'row' }}
            justify="space-between"
            align={{ base: 'start', sm: 'center' }}
            gap="3"
          >
            <Text fontFamily="mono" fontSize="xs" color={'hivecode.grey.400'}>
              {'< HIVECODE />'} · Pool de IAs para programação no terminal
            </Text>
            <HStack gap="4">
              <Text asChild fontSize="xs" color={'hivecode.grey.300'}>
                <Link to="/modelos">Modelos</Link>
              </Text>
              <Text asChild fontSize="xs" color={'hivecode.grey.300'}>
                <Link to="/cli">Instalar CLI</Link>
              </Text>
              <Text asChild fontSize="xs" color={'hivecode.grey.300'}>
                <Link to="/entrar">Entrar</Link>
              </Text>
            </HStack>
          </Flex>
        </Container>
      </Box>
    </GradeDePontos>
  )
}
