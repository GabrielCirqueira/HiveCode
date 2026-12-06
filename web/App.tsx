import { MainLayout } from '@/layouts'
import {
  Route,
  RouterProvider,
  createBrowserRouter,
  createRoutesFromElements,
} from 'react-router-dom'

import { RotaProtegida } from '@/routes'
import { lazyWithRetry } from '@/shared/utils/lazyWithRetry'

const router = createBrowserRouter(
  createRoutesFromElements(
    <Route path="/">
      <Route element={<MainLayout />}>
        <Route index lazy={() => lazyWithRetry(() => import('@/features/home/Home'))} />
        <Route
          path="hivecode"
          lazy={() => lazyWithRetry(() => import('@/features/hivecode/Hivecode'))}
        />
        <Route path="login" lazy={() => lazyWithRetry(() => import('@/features/conta/Entrar'))} />
        <Route path="entrar" lazy={() => lazyWithRetry(() => import('@/features/conta/Entrar'))} />
        <Route
          path="cadastro"
          lazy={() => lazyWithRetry(() => import('@/features/conta/Cadastrar'))}
        />
        <Route
          path="cadastrar"
          lazy={() => lazyWithRetry(() => import('@/features/conta/Cadastrar'))}
        />
        <Route path="*" lazy={() => lazyWithRetry(() => import('@/features/not-found/NotFound'))} />
      </Route>

      <Route element={<MainLayout />}>
        <Route element={<RotaProtegida />}>
          <Route path="app" lazy={() => lazyWithRetry(() => import('@/features/home/Home'))} />
          {import.meta.env.DEV ? (
            <Route
              path="app/design"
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
