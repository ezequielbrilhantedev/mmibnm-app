import { lazy, Suspense, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useSessao } from '../data/consultas';
import { Esqueleto } from '../ui/diversos';
import { ProvedorToast } from '../ui/Toast';
import { LayoutAbas } from './Layout';
import { useTema } from './preferencias';
import { Inicio } from '../telas/Inicio';
import { TelaSetlist } from '../telas/Setlist';
import { Entrar, AguardandoAprovacao } from '../telas/Entrar';

// O leitor, o repertório e a busca carregam os hinários: ficam em pedaços separados.
const Leitor = lazy(() => import('../telas/leitor/Leitor'));
const Repertorio = lazy(() => import('../telas/Repertorio'));
const Busca = lazy(() => import('../telas/Busca'));
const Escala = lazy(() => import('../telas/Escala'));
const Mais = lazy(() => import('../telas/Mais'));

function Carregando() {
  return (
    <div className="mx-auto max-w-[640px] px-4 pt-6">
      <Esqueleto linhas={5} />
    </div>
  );
}

/** Só entra quem está logado e aprovado. */
function Protegido({ children }: { children: ReactNode }) {
  const { data: membro, isLoading } = useSessao();
  const local = useLocation();
  if (isLoading) return <Carregando />;
  if (!membro) return <Navigate to="/entrar" replace state={{ de: local.pathname + local.search }} />;
  if (!membro.aprovado) return <Navigate to="/aguardando" replace />;
  return <>{children}</>;
}

export function App() {
  useTema();
  return (
    <ProvedorToast>
      <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
        <Suspense fallback={<Carregando />}>
          <Routes>
            <Route path="/entrar" element={<Entrar />} />
            <Route path="/aguardando" element={<AguardandoAprovacao />} />
            <Route
              element={
                <Protegido>
                  <LayoutAbas />
                </Protegido>
              }
            >
              <Route index element={<Inicio />} />
              <Route path="setlist" element={<TelaSetlist />} />
              <Route path="repertorio" element={<Repertorio />} />
              <Route path="escala" element={<Escala />} />
              <Route path="mais" element={<Mais />} />
              <Route path="buscar" element={<Busca />} />
            </Route>
            <Route
              path="/ler/:ref"
              element={
                <Protegido>
                  <Leitor />
                </Protegido>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
        <LinksAntigos />
      </BrowserRouter>
    </ProvedorToast>
  );
}

/** Links compartilhados no app antigo continuam funcionando: #hino-214 e ?go=escala. */
function LinksAntigos() {
  const { hash, search } = useLocation();
  const hino = /^#hino-(\d+)$/.exec(hash);
  if (hino) return <Navigate to={`/ler/cc:${hino[1]}`} replace />;
  const go = new URLSearchParams(search).get('go');
  const mapa: Record<string, string> = {
    escala: '/escala',
    playlist: '/setlist',
    cantor: '/repertorio?aba=cc',
    harpa: '/repertorio?aba=harpa',
    musicas: '/repertorio',
  };
  if (go && mapa[go]) return <Navigate to={mapa[go]} replace />;
  return null;
}
