import { CalendarCheck, House, LayoutGrid, Library, ListMusic } from 'lucide-react';
import { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { Faixa } from '../ui/Faixa';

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
                    className={`flex h-8 w-15 items-center justify-center rounded-full transition-colors ${
                      isActive ? 'bg-aba text-primaria' : 'text-texto-2 group-hover:text-texto'
                    }`}
                  >
                    <Icone size={24} aria-hidden />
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
  return <Faixa tipo="offline" texto="Sem internet. Mostrando o conteúdo salvo." />;
}

export function BannerNovaVersao() {
  const {
    needRefresh: [precisa],
    updateServiceWorker,
  } = useRegisterSW();
  if (!precisa) return null;
  return <Faixa tipo="versao" texto="Nova versão disponível" acao={{ rotulo: 'Atualizar', fazer: () => void updateServiceWorker(true) }} />;
}

/** Telas com navegação inferior (Início, Setlist, Repertório, Escala, Mais). */
export function LayoutAbas() {
  return (
    <div className="min-h-dvh">
      <div className="sticky top-0 z-40">
        <BannerNovaVersao />
        <BannerOffline />
      </div>
      <main className="mx-auto max-w-[640px] px-4 pb-28 pt-seguro">
        <Outlet />
      </main>
      <NavInferior />
    </div>
  );
}
