import { Search } from 'lucide-react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { BotaoIcone } from './Botao';

/** Topo das abas: título e busca. O sino entra junto com os Avisos (fase 9 do plano). */
export function BarraTopo({ titulo, antes }: { titulo: string; antes?: ReactNode }) {
  const navegar = useNavigate();
  return (
    <header className="flex min-h-16 items-center gap-3 pt-3 pb-1">
      {antes}
      <h1 className="min-w-0 flex-1 truncate text-[24px] leading-8 font-extrabold tracking-[-0.015em]">{titulo}</h1>
      <BotaoIcone rotulo="Buscar" onClick={() => navegar('/buscar')} className="-mr-3">
        <Search size={24} aria-hidden />
      </BotaoIcone>
    </header>
  );
}
