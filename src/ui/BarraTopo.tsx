import { Bell, Search } from 'lucide-react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { BotaoIcone } from './Botao';
import { useToast } from './Toast';

/** Topo das abas: título + busca + sino (com ponto, sem número). Sem relógio, clima ou saldo. */
export function BarraTopo({ titulo, antes, novidade = true }: { titulo: string; antes?: ReactNode; novidade?: boolean }) {
  const navegar = useNavigate();
  const toast = useToast();
  return (
    <header className="flex items-center gap-3 pt-4 pb-3">
      {antes}
      <h1 className="min-w-0 flex-1 truncate text-titulo">{titulo}</h1>
      <BotaoIcone rotulo="Buscar" onClick={() => navegar('/buscar')}>
        <Search size={24} aria-hidden />
      </BotaoIcone>
      <BotaoIcone rotulo={novidade ? 'Avisos (há novidades)' : 'Avisos'} onClick={() => toast('A central de avisos chega na próxima etapa.')}>
        <Bell size={24} aria-hidden />
        {novidade && <span className="absolute top-2.5 right-3 size-2.5 rounded-full bg-erro ring-2 ring-bg" aria-hidden />}
      </BotaoIcone>
    </header>
  );
}
