import { ModalAdicionarChave } from '@/features/chaves/components/ModalAdicionarChave'
import { useListarChaves } from '@/features/chaves/hooks/useChaves'
import { tokensHud } from '@/shared/tema/tokensHud'
import {
  EstadoDeCarregamento,
  EstadoDeErro,
  EstadoVazio,
  PainelHud,
  TituloDeSecao,
} from '@/shared/ui'
import { formatarData } from '@/shared/utils/formatarData'
import { useAuthStore } from '@/stores'
import { Button, Container, HStack, SimpleGrid, Text, VStack } from '@chakra-ui/react'
import { useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { CartaoProvedor } from './components/CartaoProvedor'
import { TabelaPagosBaratos } from './components/TabelaPagosBaratos'
import { useProvedores } from './hooks/useProvedores'
import type { ProvedorCatalogo } from './types'

type FiltroChip =
  | 'todos'
  | 'gratis_sem_cartao'
  | 'gratis_com_cartao'
  | 'pagos_baratos'
  | 'nao_treina'
  | 'com_ferramentas'

type OrdenacaoCatalogo = 'poder' | 'preco' | 'velocidade'

const CHIPS_FILTRO: { id: FiltroChip; rotulo: string }[] = [
  { id: 'todos', rotulo: 'Todos' },
  { id: 'gratis_sem_cartao', rotulo: 'Grátis sem cartão' },
  { id: 'gratis_com_cartao', rotulo: 'Grátis com cartão / crédito' },
  { id: 'pagos_baratos', rotulo: 'Pagos baratos' },
  { id: 'nao_treina', rotulo: 'Não treina com meus dados' },
  { id: 'com_ferramentas', rotulo: 'Com ferramentas' },
]

const ORDEM_VELOCIDADE: Record<string, number> = {
  groq: 1,
  cerebras: 2,
  'google-ai-studio': 3,
  'nvidia-nim': 4,
  mistral: 5,
}

function menorPrecoEntrada(provedor: ProvedorCatalogo): number {
  if (provedor.plano === 'gratis') {
    return 0
  }
  const precos = provedor.modelos
    .map((m) => m.precoEntradaPorMilhao)
    .filter((v): v is number => v !== null)
  return precos.length > 0 ? Math.min(...precos) : 999
}

export function Component() {
  const autenticado = useAuthStore((estado) => estado.autenticado)
  const { data: provedores, isLoading, isError, refetch } = useProvedores()
  const { data: chaves } = useListarChaves(autenticado)
  const [filtro, setFiltro] = useState<FiltroChip>('todos')
  const [ordenacao, setOrdenacao] = useState<OrdenacaoCatalogo>('poder')
  const [abaAtiva, setAbaAtiva] = useState<'catalogo' | 'pagos'>('catalogo')
  const [slugModalChave, setSlugModalChave] = useState<string | undefined>(undefined)
  const noPainel = useLocation().pathname.startsWith('/app')

  const slugsComChave = useMemo(() => new Set((chaves ?? []).map((c) => c.provedorSlug)), [chaves])

  const dataUltimaVerificacao = useMemo(() => {
    if (!provedores || provedores.length === 0) {
      return null
    }
    const datas = provedores.map((p) => p.verificadoEm).sort()
    return datas[datas.length - 1] ?? null
  }, [provedores])

  const filtrados = useMemo(() => {
    const lista = (provedores ?? []).filter((provedor) => {
      if (filtro === 'gratis_sem_cartao') {
        return provedor.plano === 'gratis' && !provedor.exigeCartao
      }
      if (filtro === 'gratis_com_cartao') {
        return provedor.plano === 'gratis_com_cartao' || provedor.plano === 'credito_inicial'
      }
      if (filtro === 'pagos_baratos') {
        return provedor.plano === 'pago' || provedor.plano === 'credito_inicial'
      }
      if (filtro === 'nao_treina') {
        return provedor.privacidade === 'nao_treina'
      }
      if (filtro === 'com_ferramentas') {
        return provedor.modelos.some((m) => m.suportaFerramentas)
      }
      return true
    })

    return [...lista].sort((a, b) => {
      if (ordenacao === 'preco') {
        return menorPrecoEntrada(a) - menorPrecoEntrada(b)
      }
      if (ordenacao === 'velocidade') {
        return (ORDEM_VELOCIDADE[a.slug] ?? 50) - (ORDEM_VELOCIDADE[b.slug] ?? 50)
      }
      return a.qualidadeParaCodigo - b.qualidadeParaCodigo
    })
  }, [provedores, filtro, ordenacao])

  return (
    <Container maxW="6xl" py={noPainel ? '0' : '8'} px={noPainel ? '0' : undefined}>
      <VStack gap="8" align="stretch">
        <TituloDeSecao
          numero="01."
          titulo="Catálogo de Modelos e Provedores"
          subtitulo="Escolha onde criar conta, gere sua API key gratuita ou paga barata e traga para o cofre do Hivecode."
        />

        <PainelHud p="4" destaqueSuperior={false}>
          <HStack justify="space-between" wrap="wrap" gap="3">
            <Text fontSize="sm" color={tokensHud.textoSecundario}>
              Limites, modelos gratuitos e preços mudam com frequência nas plataformas. Consulte
              sempre os termos oficiais antes de ativar.
            </Text>
            {dataUltimaVerificacao ? (
              <Text fontFamily="mono" fontSize="xs" color={tokensHud.destaque}>
                Última verificação: {formatarData(dataUltimaVerificacao)}
              </Text>
            ) : null}
          </HStack>
        </PainelHud>

        <HStack justify="space-between" wrap="wrap" gap="3">
          <HStack gap="2">
            <Button
              size="sm"
              borderRadius="0"
              bg={abaAtiva === 'catalogo' ? tokensHud.destaque : tokensHud.superficieElevada}
              color={
                abaAtiva === 'catalogo'
                  ? tokensHud.destaqueTextoSobreFundo
                  : tokensHud.textoSecundario
              }
              onClick={() => setAbaAtiva('catalogo')}
            >
              Catálogo completo ({provedores?.length ?? 0})
            </Button>
            <Button
              size="sm"
              borderRadius="0"
              bg={abaAtiva === 'pagos' ? tokensHud.destaque : tokensHud.superficieElevada}
              color={
                abaAtiva === 'pagos' ? tokensHud.destaqueTextoSobreFundo : tokensHud.textoSecundario
              }
              onClick={() => setAbaAtiva('pagos')}
            >
              Pagos baratos (US$/1M)
            </Button>
          </HStack>

          {abaAtiva === 'catalogo' ? (
            <HStack gap="2" wrap="wrap">
              <Text fontFamily="mono" fontSize="xs" color={tokensHud.textoSuave}>
                ORDENAR:
              </Text>
              {(
                [
                  { id: 'poder', rotulo: 'Melhor para programar' },
                  { id: 'preco', rotulo: 'Preço' },
                  { id: 'velocidade', rotulo: 'Velocidade' },
                ] as const
              ).map((opcao) => (
                <Button
                  key={opcao.id}
                  size="xs"
                  borderRadius="0"
                  variant="outline"
                  borderColor={ordenacao === opcao.id ? tokensHud.destaque : tokensHud.bordaFina}
                  color={ordenacao === opcao.id ? tokensHud.destaque : tokensHud.textoSecundario}
                  onClick={() => setOrdenacao(opcao.id)}
                >
                  {opcao.rotulo}
                </Button>
              ))}
            </HStack>
          ) : null}
        </HStack>

        {abaAtiva === 'catalogo' ? (
          <HStack gap="2" wrap="wrap">
            {CHIPS_FILTRO.map((chip) => {
              const ativo = filtro === chip.id
              return (
                <Button
                  key={chip.id}
                  size="xs"
                  borderRadius="0"
                  bg={ativo ? tokensHud.destaqueFundoSuave : tokensHud.superficieBase}
                  borderWidth="1px"
                  borderColor={ativo ? tokensHud.destaque : tokensHud.bordaFina}
                  color={ativo ? tokensHud.destaque : tokensHud.textoSecundario}
                  onClick={() => setFiltro(chip.id)}
                >
                  {chip.rotulo}
                </Button>
              )
            })}
          </HStack>
        ) : null}

        {isLoading ? <EstadoDeCarregamento linhas={6} colunas={2} /> : null}

        {isError ? (
          <EstadoDeErro
            mensagem="Não foi possível carregar o catálogo de provedores agora."
            aoTentarNovamente={() => refetch()}
          />
        ) : null}

        {!isLoading && !isError && abaAtiva === 'pagos' ? (
          <TabelaPagosBaratos provedores={provedores ?? []} />
        ) : null}

        {!isLoading && !isError && abaAtiva === 'catalogo' && filtrados.length === 0 ? (
          <EstadoVazio
            titulo="Nenhum provedor nesse filtro"
            descricao="Limpe ou troque os filtros para visualizar outras opções do catálogo."
            rotuloAcao="Mostrar todos"
            aoAcionar={() => setFiltro('todos')}
          />
        ) : null}

        {!isLoading && !isError && abaAtiva === 'catalogo' && filtrados.length > 0 ? (
          <SimpleGrid columns={{ base: 1, lg: 2 }} gap="5">
            {filtrados.map((provedor) => (
              <CartaoProvedor
                key={provedor.slug}
                provedor={provedor}
                autenticado={autenticado}
                temChaveCadastrada={slugsComChave.has(provedor.slug)}
                aoAbrirModalChave={(slug) => setSlugModalChave(slug)}
              />
            ))}
          </SimpleGrid>
        ) : null}

        <ModalAdicionarChave
          key={slugModalChave ?? 'modal-modelos'}
          aberto={Boolean(slugModalChave)}
          provedores={provedores ?? []}
          provedorInicialSlug={slugModalChave}
          aoFechar={() => setSlugModalChave(undefined)}
        />
      </VStack>
    </Container>
  )
}
