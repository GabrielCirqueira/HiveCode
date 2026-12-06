import { useVersaoCli } from '@/features/cli/hooks/useVersaoCli'
import { useProvedores } from '@/features/modelos/hooks/useProvedores'
import { tokensHud } from '@/shared/tema/tokensHud'
import {
  BotaoCortado,
  CartaoTecnico,
  EtiquetaDeStatus,
  PainelHud,
  TituloDeSecao,
} from '@/shared/ui'
import { Box, Container, HStack, Heading, SimpleGrid, Text, VStack } from '@chakra-ui/react'
import { Clock, FileWarning, History, RefreshCw, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { DemonstracaoTerminal } from './components/DemonstracaoTerminal'
import { PerguntasFrequentes } from './components/PerguntasFrequentes'
import { PreviaModelos } from './components/PreviaModelos'

const PASSOS_COMO_FUNCIONA = [
  {
    numero: '01',
    titulo: 'Crie sua conta',
    descricao: 'Cadastre-se em segundos para centralizar chaves, ordem do pool e dispositivos.',
  },
  {
    numero: '02',
    titulo: 'Pegue chaves nas plataformas',
    descricao:
      'Use o catálogo de Modelos com passo a passo e links diretos para gerar suas API keys.',
  },
  {
    numero: '03',
    titulo: 'Instale e vincule o CLI',
    descricao: 'Rode o instalador e cole o token HIVE-XXXX-XXXX no terminal com hivecode login.',
  },
  {
    numero: '04',
    titulo: 'Programe sem interrupções',
    descricao:
      'Quando um modelo atinge o limite de cota, o Hivecode troca para o próximo do seu pool.',
  },
] as const

const RECURSOS = [
  {
    icone: RefreshCw,
    titulo: 'Troca automática entre provedores',
    descricao: 'Alterna sem perder o histórico quando um modelo bate 429 ou falha.',
  },
  {
    icone: Clock,
    titulo: 'Espera inteligente de cotas',
    descricao: 'Aguarda pausas curtas no mesmo modelo e exibe o horário real de retorno.',
  },
  {
    icone: ShieldCheck,
    titulo: 'Verificação TypeScript pós-edição',
    descricao: 'Detecta erros de compilação automaticamente após editar e tenta corrigir.',
  },
  {
    icone: History,
    titulo: 'Sessões organizadas na web',
    descricao: 'Retome conversas no terminal e acompanhe seus dispositivos vinculados.',
  },
  {
    icone: FileWarning,
    titulo: 'Relatório de erro com um comando',
    descricao: 'Diagnóstico completo com hivecode doctor sem vazar chaves ou segredos.',
  },
] as const

export function Component() {
  const { data: versaoCli } = useVersaoCli()
  const { data: provedores, isLoading: carregandoProvedores } = useProvedores()

  return (
    <Container maxW="6xl" py={{ base: '10', md: '16' }}>
      <VStack gap="16" align="stretch">
        <PainelHud p={{ base: '6', md: '10' }}>
          <SimpleGrid columns={{ base: 1, lg: 2 }} gap="8" alignItems="center">
            <VStack align="start" gap="5">
              <HStack gap="2" wrap="wrap">
                <EtiquetaDeStatus variante="info">
                  {versaoCli?.versao ? `CLI v${versaoCli.versao}` : 'HIVECODE CLI'}
                </EtiquetaDeStatus>
                {provedores && provedores.length > 0 ? (
                  <EtiquetaDeStatus variante="gratis">
                    {provedores.length} provedores no catálogo
                  </EtiquetaDeStatus>
                ) : null}
              </HStack>

              <Heading
                as="h1"
                fontSize={{ base: '3xl', md: '5xl' }}
                lineHeight="1.08"
                fontFamily="heading"
                textTransform="uppercase"
                letterSpacing="wider"
                color={tokensHud.textoPrincipal}
              >
                SEU POOL DE IAS GRATUITAS NO TERMINAL
              </Heading>

              <Text fontSize={{ base: 'md', md: 'lg' }} color={tokensHud.textoSecundario}>
                Conecte várias APIs gratuitas de programação com troca automática quando uma cota
                esgota — sem copiar .env entre máquinas.
              </Text>

              <HStack gap="3" wrap="wrap" pt="2">
                <BotaoCortado asChild variante="primario" size="lg">
                  <Link to="/cadastrar">Criar conta</Link>
                </BotaoCortado>
                <BotaoCortado asChild variante="fantasma" size="lg">
                  <Link to="/cli">Instalar o CLI</Link>
                </BotaoCortado>
              </HStack>
            </VStack>

            <DemonstracaoTerminal />
          </SimpleGrid>
        </PainelHud>

        <VStack gap="6" align="stretch">
          <TituloDeSecao
            numero="01."
            titulo="Como funciona"
            subtitulo="Do cadastro ao primeiro código editado no terminal em quatro passos."
          />
          <SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} gap="4">
            {PASSOS_COMO_FUNCIONA.map((passo) => (
              <CartaoTecnico key={passo.numero}>
                <VStack align="start" gap="2.5">
                  <Text
                    fontFamily="mono"
                    fontSize="xl"
                    fontWeight="bold"
                    color={tokensHud.destaque}
                  >
                    {passo.numero}
                  </Text>
                  <Heading
                    as="h3"
                    size="sm"
                    fontFamily="heading"
                    textTransform="uppercase"
                    color={tokensHud.textoPrincipal}
                  >
                    {passo.titulo}
                  </Heading>
                  <Text fontSize="sm" color={tokensHud.textoSecundario}>
                    {passo.descricao}
                  </Text>
                </VStack>
              </CartaoTecnico>
            ))}
          </SimpleGrid>
        </VStack>

        <VStack gap="6" align="stretch">
          <TituloDeSecao
            numero="02."
            titulo="Recursos do Hivecode"
            subtitulo="Feito para manter o fluxo de programação contínuo e seguro."
          />
          <SimpleGrid columns={{ base: 1, md: 3 }} gap="4">
            {RECURSOS.map((recurso) => {
              const Icone = recurso.icone
              return (
                <CartaoTecnico key={recurso.titulo}>
                  <VStack align="start" gap="2.5">
                    <Box color={tokensHud.destaque}>
                      <Icone size={20} />
                    </Box>
                    <Heading
                      as="h3"
                      size="sm"
                      fontFamily="heading"
                      color={tokensHud.textoPrincipal}
                    >
                      {recurso.titulo}
                    </Heading>
                    <Text fontSize="sm" color={tokensHud.textoSecundario}>
                      {recurso.descricao}
                    </Text>
                  </VStack>
                </CartaoTecnico>
              )
            })}
          </SimpleGrid>
        </VStack>

        <VStack gap="6" align="stretch">
          <TituloDeSecao
            numero="03."
            titulo="Prévia do catálogo de modelos"
            subtitulo="Provedores reais carregados diretamente da API do catálogo."
          />
          <PreviaModelos provedores={provedores} carregando={carregandoProvedores} />
        </VStack>

        <VStack gap="6" align="stretch">
          <TituloDeSecao numero="04." titulo="Perguntas frequentes" />
          <PerguntasFrequentes />
        </VStack>
      </VStack>
    </Container>
  )
}
