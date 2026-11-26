import { CalendarCheck, House, LayoutGrid, Library, ListMusic, Radio, WifiOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useAoVivo, usePeca, useSessao } from '../data/consultas';

const ABAS = [
  { para: '/', rotulo: 'Início', Icone: House },
  { para: '/setlist', rotulo: 'Setlist', Icone: ListMusic },
  { para: '/repertorio', rotulo: 'Repertório', Icone: Library },
  { para: '/escala', rotulo: 'Escala', Icone: CalendarCheck },
  { para: '/mais', rotulo: 'Mais', Icone: LayoutGrid },
];

function NavInferior() {
  return (
    <nav aria-label="Navegação principal" className="fixed inset-x-0 bottom-0 z-30 border-t border-borda bg-bg/95 backdrop-blur pb-seguro">
      <ul className="mx-auto flex max-w-[640px] justify-around px-1 pt-2 pb-2">
        {ABAS.map(({ para, rotulo, Icone }) => (
          <li key={para} className="flex-1">
            <NavLink to={para} end={para === '/'} className="group flex min-h-14 flex-col items-center gap-1">
              {({ isActive }) => (
                <>
                  <span
                    className={`flex h-8 w-14 items-center justify-center rounded-full transition-colors ${
                      isActive ? 'bg-primaria-suave text-primaria' : 'text-texto-2 group-hover:text-texto'
                    }`}
                  >
                    <Icone size={22} strokeWidth={2} aria-hidden />
                  </span>
                  <span className={`text-[12px] ${isActive ? 'font-extrabold text-primaria' : 'font-semibold text-texto-2'}`}>
                    {rotulo}
                  </span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Mini-player do Ao vivo, acima da navegação, enquanto alguém conduz. */
function MiniPlayerAoVivo() {
  const aoVivo = useAoVivo();
  const { data: eu } = useSessao();
  const { peca } = usePeca(aoVivo.ref ?? '');
  const navegar = useNavigate();
  const { pathname } = useLocation();
  // No Início o Ao vivo aparece como faixa no topo (1d); aqui não repete.
  if (!aoVivo.ativo || !aoVivo.ref || pathname === '/') return null;
  const souLider = aoVivo.conduzidoPor?.id === eu?.id;
  return (
    <div className="fixed inset-x-0 bottom-[86px] z-30 flex justify-center px-3 pb-seguro">
      <button
        type="button"
        onClick={() => navegar(`/ler/${aoVivo.ref}?aovivo=1`)}
        className="flex w-full max-w-[620px] items-center gap-3 rounded-2xl bg-dourado px-4 py-2.5 text-left text-[#3a2c00] shadow-lg"
      >
        <Radio size={20} aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] font-bold">
            {souLider ? 'Você está conduzindo' : `Ao vivo · ${aoVivo.conduzidoPor?.nome ?? 'Líder'}`}
          </span>
          <span className="block truncate text-[15px] font-extrabold">{peca?.titulo ?? 'Carregando…'}</span>
        </span>
        <span className="rounded-lg bg-[#3a2c00] px-3 py-2 text-[14px] font-bold text-dourado">{souLider ? 'Voltar' : 'Entrar'}</span>
      </button>
    </div>
  );
}

export function BannerOffline() {
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    addEventListener('online', on);
    addEventListener('offline', off);
    return () => {
      removeEventListener('online', on);
      removeEventListener('offline', off);
    };
  }, []);
  if (online) return null;
  return (
    <div role="status" className="flex items-center gap-2 bg-surface-2 px-4 py-2 text-legenda text-texto-2">
      <WifiOff size={16} aria-hidden /> Você está sem internet. Mostrando o conteúdo salvo.
    </div>
  );
}

export function BannerNovaVersao() {
  const {
    needRefresh: [precisa],
    updateServiceWorker,
  } = useRegisterSW();
  if (!precisa) return null;
  return (
    <div role="status" className="flex items-center justify-between gap-3 bg-primaria px-4 py-2 text-[14px] text-sobre-primaria">
      <span className="font-semibold">Nova versão disponível</span>
      <button type="button" className="min-h-10 rounded-lg bg-sobre-primaria/15 px-3 font-bold" onClick={() => updateServiceWorker(true)}>
        Atualizar
      </button>
    </div>
  );
}

/** Telas com navegação inferior (Início, Setlist, Repertório, Escala, Mais). */
export function LayoutAbas() {
  return (
    <div className="min-h-dvh">
      <div className="sticky top-0 z-40">
        <BannerNovaVersao />
        <BannerOffline />
      </div>
      <main className="mx-auto max-w-[640px] px-4 pb-44 pt-seguro">
        <Outlet />
      </main>
      <MiniPlayerAoVivo />
      <NavInferior />
    </div>
  );
}
