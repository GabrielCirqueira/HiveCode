import { useSair } from '@/features/conta/hooks/useSair'
import { useListarDispositivos } from '@/features/dispositivos/hooks/useDispositivos'
import { tokensHud } from '@/shared/tema/tokensHud'
import { EtiquetaDeStatus } from '@/shared/ui'
import { useAuthStore } from '@/stores'
import { Box, Button, Flex, HStack, Text, VStack } from '@chakra-ui/react'
import {
  Activity,
  Cpu,
  FileWarning,
  History,
  KeyRound,
  Laptop,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  SlidersHorizontal,
  Terminal,
  User,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'

const GRUPOS_DO_MENU = [
  {
    rotulo: 'Início',
    itens: [{ rotulo: 'Painel', destino: '/app', icone: LayoutDashboard }],
  },
  {
    rotulo: 'Catálogo',
    itens: [
      { rotulo: 'Modelos', destino: '/app/modelos', icone: Cpu },
      { rotulo: 'CLI', destino: '/app/cli', icone: Terminal },
    ],
  },
  {
    rotulo: 'Operação',
    itens: [
      { rotulo: 'Chaves', destino: '/app/chaves', icone: KeyRound },
      { rotulo: 'Meu pool', destino: '/app/pool', icone: Layers },
      { rotulo: 'Dispositivos', destino: '/app/dispositivos', icone: Laptop },
      { rotulo: 'Sessões', destino: '/app/sessoes', icone: History },
      { rotulo: 'Relatórios', destino: '/app/relatorios', icone: FileWarning },
      { rotulo: 'Uso', destino: '/app/uso', icone: Activity },
    ],
  },
  {
    rotulo: 'Conta',
    itens: [
      { rotulo: 'Preferências', destino: '/app/preferencias', icone: SlidersHorizontal },
      { rotulo: 'Conta', destino: '/app/conta', icone: User },
    ],
  },
] as const

function destinoAtivo(destino: string, caminho: string): boolean {
  if (destino === '/app') {
    return caminho === '/app'
  }
  return caminho === destino || caminho.startsWith(`${destino}/`)
}

export function LayoutDoApp() {
  const usuario = useAuthStore((estado) => estado.usuario)
  const location = useLocation()
  const { mutate: sair, isPending } = useSair()
  const { data: dispositivos } = useListarDispositivos()
  const [menuMovelAberto, setMenuMovelAberto] = useState(false)
  const totalDispositivos = dispositivos?.length ?? 0

  return (
    <Flex minH="100vh" bg={tokensHud.superficieBase}>
      <Box
        as="aside"
        w={{ base: 'full', lg: '248px' }}
        flexShrink={0}
        bg={tokensHud.fundoPreto}
        borderRightWidth={{ base: '0', lg: '1px' }}
        borderBottomWidth={{ base: '1px', lg: '0' }}
        borderColor={tokensHud.bordaFina}
        display="flex"
        flexDirection="column"
      >
        <Flex
          align="center"
          justify="space-between"
          px="4"
          py="4"
          borderBottomWidth="1px"
          borderColor={tokensHud.bordaFina}
        >
          <Text
            asChild
            fontFamily="mono"
            fontWeight="bold"
            fontSize="md"
            letterSpacing="wider"
            color={tokensHud.destaque}
          >
            <Link to="/app">{'< HIVECODE />'}</Link>
          </Text>
          <Button
            display={{ base: 'inline-flex', lg: 'none' }}
            variant="ghost"
            size="sm"
            color={tokensHud.textoPrincipal}
            aria-label="Alternar menu lateral"
            onClick={() => setMenuMovelAberto((atual) => !atual)}
          >
            {menuMovelAberto ? <X size={18} /> : <Menu size={18} />}
          </Button>
        </Flex>

        <Box
          px="4"
          py="3"
          borderBottomWidth="1px"
          borderColor={tokensHud.bordaFina}
          display={{ base: menuMovelAberto ? 'block' : 'none', lg: 'block' }}
        >
          <Text fontFamily="heading" fontSize="sm" color={tokensHud.textoPrincipal} truncate>
            {usuario?.nome || 'Conta ativa'}
          </Text>
          <Text fontFamily="mono" fontSize="xs" color={tokensHud.textoSuave} truncate>
            {usuario?.email || 'sem e-mail'}
          </Text>
        </Box>

        <VStack
          as="nav"
          align="stretch"
          gap="4"
          py="4"
          flex="1"
          overflowY="auto"
          display={{ base: menuMovelAberto ? 'flex' : 'none', lg: 'flex' }}
        >
          {GRUPOS_DO_MENU.map((grupo) => (
            <Box key={grupo.rotulo}>
              <Text
                px="4"
                mb="1"
                fontFamily="mono"
                fontSize="xs"
                letterSpacing="wider"
                color={tokensHud.textoSuave}
              >
                {grupo.rotulo.toUpperCase()}
              </Text>
              {grupo.itens.map((item) => {
                const ativo = destinoAtivo(item.destino, location.pathname)
                const Icone = item.icone
                return (
                  <Box
                    key={item.destino}
                    asChild
                    px="3"
                    py="2"
                    mx="2"
                    borderLeftWidth="2px"
                    borderColor={ativo ? tokensHud.destaque : 'transparent'}
                    bg={ativo ? tokensHud.superficieElevada : 'transparent'}
                    color={ativo ? tokensHud.destaque : tokensHud.textoSecundario}
                    _hover={{ bg: tokensHud.superficieElevada, color: tokensHud.textoPrincipal }}
                    onClick={() => setMenuMovelAberto(false)}
                  >
                    <Link to={item.destino}>
                      <HStack gap="3">
                        <Icone size={15} />
                        <Text fontFamily="heading" fontSize="sm" letterSpacing="wide">
                          {item.rotulo}
                        </Text>
                      </HStack>
                    </Link>
                  </Box>
                )
              })}
            </Box>
          ))}
        </VStack>

        <Box
          px="4"
          py="3"
          borderTopWidth="1px"
          borderColor={tokensHud.bordaFina}
          display={{ base: menuMovelAberto ? 'block' : 'none', lg: 'block' }}
        >
          <Button
            variant="ghost"
            size="sm"
            w="full"
            justifyContent="flex-start"
            color={tokensHud.textoSecundario}
            _hover={{ color: tokensHud.perigoTexto }}
            loading={isPending}
            onClick={() => sair()}
          >
            <LogOut size={15} />
            Sair da conta
          </Button>
        </Box>
      </Box>

      <Flex direction="column" flex="1" minW="0">
        <Flex
          as="header"
          align="center"
          justify="space-between"
          px={{ base: '4', md: '8' }}
          py="3"
          bg={tokensHud.fundoPreto}
          borderBottomWidth="1px"
          borderColor={tokensHud.bordaFina}
        >
          <EtiquetaDeStatus variante={totalDispositivos > 0 ? 'gratis' : 'info'}>
            {totalDispositivos > 0
              ? `${totalDispositivos} CLI vinculado${totalDispositivos > 1 ? 's' : ''}`
              : 'Nenhum CLI vinculado'}
          </EtiquetaDeStatus>
          <Text fontFamily="mono" fontSize="xs" color={tokensHud.destaque}>
            PAINEL
          </Text>
        </Flex>

        <Box as="main" flex="1" px={{ base: '4', md: '8' }} py="6">
          <Box maxW="6xl" mx="auto">
            <Outlet />
          </Box>
        </Box>
      </Flex>
    </Flex>
  )
}
