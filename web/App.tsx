import { LayoutDoApp, LayoutPublico } from '@/layouts'
import { RotaProtegida } from '@/routes'
import { lazyWithRetry } from '@/shared/utils/lazyWithRetry'
import {
  Navigate,
  Route,
  RouterProvider,
  createBrowserRouter,
  createRoutesFromElements,
} from 'react-router-dom'

const router = createBrowserRouter(
  createRoutesFromElements(
    <Route path="/">
      <Route element={<LayoutPublico />}>
        <Route index lazy={() => lazyWithRetry(() => import('@/features/inicio/Inicio'))} />
        <Route
          path="modelos"
          lazy={() => lazyWithRetry(() => import('@/features/modelos/Modelos'))}
        />
        <Route path="cli" lazy={() => lazyWithRetry(() => import('@/features/cli/Cli'))} />
        <Route path="hivecode" lazy={() => lazyWithRetry(() => import('@/features/cli/Cli'))} />
        <Route
          path="privacidade"
          lazy={() => lazyWithRetry(() => import('@/features/inicio/Privacidade'))}
        />
        <Route path="entrar" lazy={() => lazyWithRetry(() => import('@/features/conta/Entrar'))} />
        <Route
          path="cadastrar"
          lazy={() => lazyWithRetry(() => import('@/features/conta/Cadastrar'))}
        />
        <Route path="login" element={<Navigate to="/entrar" replace />} />
        <Route path="cadastro" element={<Navigate to="/cadastrar" replace />} />
        <Route path="*" lazy={() => lazyWithRetry(() => import('@/features/not-found/NotFound'))} />
      </Route>

      <Route element={<RotaProtegida />}>
        <Route path="app" element={<LayoutDoApp />}>
          <Route index lazy={() => lazyWithRetry(() => import('@/features/painel/Painel'))} />
          <Route
            path="modelos"
            lazy={() => lazyWithRetry(() => import('@/features/modelos/Modelos'))}
          />
          <Route
            path="chaves"
            lazy={() => lazyWithRetry(() => import('@/features/chaves/Chaves'))}
          />
          <Route path="pool" lazy={() => lazyWithRetry(() => import('@/features/pool/Pool'))} />
          <Route path="cli" lazy={() => lazyWithRetry(() => import('@/features/cli/Cli'))} />
          <Route
            path="dispositivos"
            lazy={() => lazyWithRetry(() => import('@/features/dispositivos/Dispositivos'))}
          />
          <Route
            path="sessoes"
            lazy={() => lazyWithRetry(() => import('@/features/sessoes/Sessoes'))}
          />
          <Route
            path="sessoes/:uuid"
            lazy={() => lazyWithRetry(() => import('@/features/sessoes/DetalheDaSessao'))}
          />
          <Route
            path="relatorios"
            lazy={() => lazyWithRetry(() => import('@/features/relatorios/Relatorios'))}
          />
          <Route
            path="relatorios/:uuid"
            lazy={() => lazyWithRetry(() => import('@/features/relatorios/DetalheDoRelatorio'))}
          />
          <Route path="uso" lazy={() => lazyWithRetry(() => import('@/features/uso/Uso'))} />
          <Route
            path="preferencias"
            lazy={() => lazyWithRetry(() => import('@/features/preferencias/Preferencias'))}
          />
          <Route path="conta" lazy={() => lazyWithRetry(() => import('@/features/conta/Conta'))} />
          {import.meta.env.DEV ? (
            <Route
              path="design"
              lazy={() => lazyWithRetry(() => import('@/features/design/GaleriaDesign'))}
            />
          ) : null}
        </Route>
      </Route>
    </Route>
  )
)

export default function App() {
  return <RouterProvider router={router} />
}
