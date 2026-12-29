import type { ButtonHTMLAttributes, ReactNode } from 'react';

/** Filtro ou opção que liga e desliga. Sem `ativo`, é um atalho comum (ex.: busca recente). */
export function Chip({
  ativo,
  icone,
  children,
  className = '',
  ...resto
}: { ativo?: boolean; icone?: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-pressed={ativo}
      className={`inline-flex h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-full border px-4 text-[14px] font-semibold transition-colors ${
        ativo ? 'border-transparent bg-primaria text-sobre-primaria' : 'border-borda-forte text-texto hover:bg-surface-2'
      } ${className}`}
      {...resto}
    >
      {icone}
      {children}
    </button>
  );
}
