import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variante = 'primario' | 'secundario' | 'terciario' | 'perigo';

const ESTILOS: Record<Variante, string> = {
  primario: 'border-transparent bg-primaria text-sobre-primaria hover:bg-primaria-hover',
  secundario: 'border-borda-forte bg-surface text-primaria hover:bg-primaria-suave',
  terciario: 'border-transparent text-primaria hover:bg-primaria-suave',
  perigo: 'border-transparent bg-erro text-sobre-erro hover:opacity-90',
};

/** Aparência de botão para quem não é `<button>`, como um link externo. */
export function classeBotao(variante: Variante = 'primario', className = '') {
  return `inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border px-5 text-corpo font-bold whitespace-nowrap transition-colors ${ESTILOS[variante]} ${className}`;
}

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
      className={classeBotao(
        variante,
        `disabled:cursor-not-allowed disabled:border-transparent disabled:bg-surface-2 disabled:text-apoio ${largo ? 'w-full' : ''} ${className}`,
      )}
      {...resto}
    >
      {icone}
      {children}
    </button>
  );
}

/** Botão só de ícone, alvo de 48 px, sempre com rótulo acessível. `tonal` tem fundo próprio. */
export function BotaoIcone({
  rotulo,
  tonal,
  children,
  className = '',
  ...resto
}: ButtonHTMLAttributes<HTMLButtonElement> & { rotulo: string; tonal?: boolean }) {
  return (
    <button
      type="button"
      aria-label={rotulo}
      title={rotulo}
      className={`relative inline-flex size-12 shrink-0 items-center justify-center rounded-full transition-colors disabled:text-borda-forte ${
        tonal ? 'bg-surface-2 text-primaria hover:bg-primaria-suave' : 'text-texto hover:bg-surface-2'
      } ${className}`}
      {...resto}
    >
      {children}
    </button>
  );
}
