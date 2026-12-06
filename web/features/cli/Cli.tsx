import { tokensHud } from '@/shared/tema/tokensHud'
import {
  BotaoCortado,
  CampoDeCodigo,
  CartaoTecnico,
  EstadoDeCarregamento,
  EtiquetaDeStatus,
  PainelHud,
  TituloDeSecao,
} from '@/shared/ui'
import { formatarData } from '@/shared/utils/formatarData'
import { useAuthStore } from '@/stores'
import { Button, Container, Heading, HStack, SimpleGrid, Text, VStack } from '@chakra-ui/react'
import { ExternalLink, Terminal } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useVersaoCli } from './hooks/useVersaoCli'

type SistemaOperacional = 'linux' | 'macos' | 'wsl' | 'windows'

const ABAS_SISTEMA: { id: SistemaOperacional; rotulo: string }[] = [
  { id: 'linux', rotulo: 'Linux' },
  { id: 'macos', rotulo: 'macOS' },
  { id: 'wsl', rotulo: 'WSL' },
  { id: 'windows', rotulo: 'Windows' },
]

const FAQ_CLI = [
  {
    pergunta: 'Quais são os requisitos mínimos?',
    resposta:
      'O binário é autossuficiente (compilado com Bun) e não exige Node nem Bun instalados na máquina. Apenas curl/bash no Linux/macOS/WSL ou PowerShell 5+ no Windows.',
  },
  {
    pergunta: 'Como funciona a cópia de texto no WSL?',
    resposta:
      'No WSL o Hivecode envia o texto para o clip.exe em UTF-16 LE com BOM, garantindo acentos, emojis e caracteres de moldura intactos ao colar no Windows.',
  },
  {
    pergunta: 'Como atualizar para uma nova versão?',
    resposta:
      'Execute hivecode atualizar no terminal. O comando baixa a última release estável, valida o SHA256SUMS e substitui o binário atomicamente.',
  },
  {
    pergunta: 'Como desinstalar o Hivecode CLI?',
    resposta:
      'Remova o binário (~/.local/bin/hivecode no Linux/macOS/WSL ou a pasta do instalador no Windows) e, se desejar, apague ~/.config/hivecode/.',
  },
] as const

function detectarSistemaPadrao(): SistemaOperacional {
  if (typeof navigator === 'undefined') {
    return 'linux'
  }
  const ua = navigator.userAgent.toLowerCase()
  if (ua.includes('mac')) {
    return 'macos'
  }
  if (ua.includes('win')) {
    return 'windows'
  }
  return 'linux'
}

export function Component() {
  const autenticado = useAuthStore((estado) => estado.autenticado)
  const { data: manifesto, isLoading, isError } = useVersaoCli()
  const [sistema, setSistema] = useState<SistemaOperacional>(detectarSistemaPadrao)
  const noPainel = useLocation().pathname.startsWith('/app')

  const plataformaAtual = manifesto?.plataformas?.[sistema]

  return (
    <Container maxW="6xl" py={noPainel ? '0' : '8'} px={noPainel ? '0' : undefined}>
      <VStack gap="10" align="stretch">
        <TituloDeSecao
          numero="01."
          titulo="Instalar o Hivecode CLI"
          subtitulo="Instale em um comando, valide o checksum automaticamente e vincule ao seu cofre web."
        />

        {isLoading ? <EstadoDeCarregamento linhas={2} /> : null}

        {isError ? (
          <PainelHud borderColor={tokensHud.alertaBorda}>
            <VStack align="start" gap="2">
              <Heading as="h3" size="sm" fontFamily="heading" color={tokensHud.alertaTexto}>
                Manifesto de versão indisponível no momento
              </Heading>
              <Text fontSize="sm" color={tokensHud.textoSecundario}>
                O servidor não encontrou o manifesto de release atual. Você ainda pode baixar o binário diretamente pela aba Releases do GitHub ou rodar make build na pasta cli/.
              </Text>
            </VStack>
          </PainelHud>
        ) : null}

        {manifesto ? (
          <PainelHud>
            <VStack align="stretch" gap="5">
              <HStack justify="space-between" wrap="wrap" gap="3">
                <HStack gap="2" wrap="wrap">
                  <EtiquetaDeStatus variante="gratis">v{manifesto.versao}</EtiquetaDeStatus>
                  <EtiquetaDeStatus variante="info">
                    Publicada em {formatarData(manifesto.data)}
                  </EtiquetaDeStatus>
                </HStack>
                <HStack gap="1.5" wrap="wrap">
                  {ABAS_SISTEMA.map((aba) => (
                    <Button
                      key={aba.id}
                      size="xs"
                      borderRadius="0"
                      bg={sistema === aba.id ? tokensHud.destaque : tokensHud.superficieElevada}
                      color={
                        sistema === aba.id
                          ? tokensHud.destaqueTextoSobreFundo
                          : tokensHud.textoSecundario
                      }
                      onClick={() => setSistema(aba.id)}
                    >
                      {aba.rotulo}
                    </Button>
                  ))}
                </HStack>
              </HStack>

              {plataformaAtual ? (
                <VStack align="stretch" gap="3">
                  <CampoDeCodigo
                    rotulo={`Instalação — ${plataformaAtual.plataforma}`}
                    codigo={plataformaAtual.comando}
                  />
                  <HStack justify="space-between" wrap="wrap" gap="2">
                    <Text fontFamily="mono" fontSize="xs" color={tokensHud.textoSuave}>
                      Integridade: {plataformaAtual.sha256}
                    </Text>
                    <BotaoCortado asChild variante="fantasma" size="xs">
                      <a href={plataformaAtual.url} target="_blank" rel="noopener noreferrer">
                        Ver release no GitHub
                        <ExternalLink size={12} />
                      </a>
                    </BotaoCortado>
                  </HStack>
                </VStack>
              ) : null}

              {manifesto.notas.length > 0 ? (
                <VStack
                  align="start"
                  gap="1.5"
                  pt="3"
                  borderTopWidth="1px"
                  borderColor={tokensHud.bordaFina}
                >
                  <Text fontFamily="mono" fontSize="xs" color={tokensHud.destaque}>
                    NOVIDADES DA VERSÃO {manifesto.versao}
                  </Text>
                  {manifesto.notas.map((nota) => (
                    <Text key={nota} fontSize="sm" color={tokensHud.textoSecundario}>
                      · {nota}
                    </Text>
                  ))}
                </VStack>
              ) : null}
            </VStack>
          </PainelHud>
        ) : null}

        <SimpleGrid columns={{ base: 1, md: 2 }} gap="5">
          <CartaoTecnico interativo={false}>
            <VStack align="stretch" gap="3">
              <HStack gap="2" color={tokensHud.destaque}>
                <Terminal size={16} />
                <Heading as="h3" size="sm" fontFamily="heading" textTransform="uppercase">
                  02. Verifique a instalação
                </Heading>
              </HStack>
              <Text fontSize="sm" color={tokensHud.textoSecundario}>
                Confirme que o binário está no seu PATH exibindo a versão instalada.
              </Text>
              <CampoDeCodigo codigo="hivecode --version" />
            </VStack>
          </CartaoTecnico>

          <CartaoTecnico interativo={false}>
            <VStack align="stretch" gap="3">
              <HStack gap="2" color={tokensHud.destaque}>
                <Terminal size={16} />
                <Heading as="h3" size="sm" fontFamily="heading" textTransform="uppercase">
                  03. Vincule à sua conta
                </Heading>
              </HStack>
              <Text fontSize="sm" color={tokensHud.textoSecundario}>
                Gere um token HIVE-XXXX-XXXX na web e cole no comando abaixo para sincronizar suas chaves.
              </Text>
              <CampoDeCodigo codigo="hivecode login" />
              {autenticado ? (
                <BotaoCortado asChild variante="primario" size="sm" alignSelf="start">
                  <Link to="/app/dispositivos?vincular=1">Gerar token de vinculação</Link>
                </BotaoCortado>
              ) : (
                <BotaoCortado asChild variante="fantasma" size="sm" alignSelf="start">
                  <Link to="/entrar">Entrar para gerar token</Link>
                </BotaoCortado>
              )}
            </VStack>
          </CartaoTecnico>
        </SimpleGrid>

        <VStack gap="4" align="stretch">
          <TituloDeSecao
            numero="02."
            titulo="Desenvolvimento local (localhost)"
            subtitulo="Aponte o CLI para sua instância Docker ou servidor local sem alterar código."
          />
          <CartaoTecnico interativo={false}>
            <VStack align="stretch" gap="3">
              <Text fontSize="sm" color={tokensHud.textoSecundario}>
                Suba a stack com make web-dev, crie o usuário demo e o catálogo com make web-seed,
                entre em /entrar e gere o token em Dispositivos. O perfil local aceita HTTP só em
                localhost. Produção exige HTTPS e o CLI recusa o contrário.
              </Text>
              <CampoDeCodigo
                rotulo="Perfil local"
                codigo="hivecode login --perfil local --url http://localhost:8010"
              />
            </VStack>
          </CartaoTecnico>
        </VStack>

        <VStack gap="4" align="stretch">
          <TituloDeSecao numero="03." titulo="Perguntas frequentes sobre o CLI" />
          <SimpleGrid columns={{ base: 1, md: 2 }} gap="4">
            {FAQ_CLI.map((item) => (
              <CartaoTecnico key={item.pergunta} interativo={false}>
                <VStack align="start" gap="2">
                  <Heading as="h3" size="sm" fontFamily="heading" color={tokensHud.destaque}>
                    {item.pergunta}
                  </Heading>
                  <Text fontSize="sm" color={tokensHud.textoSecundario}>
                    {item.resposta}
                  </Text>
                </VStack>
              </CartaoTecnico>
            ))}
          </SimpleGrid>
        </VStack>
      </VStack>
    </Container>
  )
}
