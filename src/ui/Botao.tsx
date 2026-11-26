import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variante = 'primario' | 'secundario' | 'terciario' | 'perigo';

const ESTILOS: Record<Variante, string> = {
  primario: 'bg-primaria text-sobre-primaria hover:bg-primaria-hover disabled:bg-borda disabled:text-apoio',
  secundario:
    'border border-borda bg-surface text-primaria hover:bg-primaria-suave disabled:text-apoio disabled:hover:bg-surface',
  terciario: 'text-primaria hover:bg-primaria-suave disabled:text-apoio',
  perigo: 'bg-erro text-white hover:opacity-90',
};

export function Botao({
  variante = 'primario',
  icone,
  largo,
  className = '',
  children,
  ...resto
}: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante; icone?: ReactNode; largo?: boolean }) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 text-[15px] font-bold transition-colors disabled:cursor-not-allowed ${ESTILOS[variante]} ${largo ? 'w-full' : ''} ${className}`}
      {...resto}
    >
      {icone}
      {children}
    </button>
  );
}

/** Botão só de ícone, alvo de 48 px, sempre com rótulo acessível. */
export function BotaoIcone({
  rotulo,
  children,
  className = '',
  ...resto
}: ButtonHTMLAttributes<HTMLButtonElement> & { rotulo: string }) {
  return (
    <button
      type="button"
      aria-label={rotulo}
      title={rotulo}
      className={`relative inline-flex size-12 shrink-0 items-center justify-center rounded-full text-texto transition-colors hover:bg-surface-2 ${className}`}
      {...resto}
    >
      {children}
    </button>
  );
}
