import { Check, Clock, X } from 'lucide-react';
import type { ReactNode } from 'react';

const TIPOS = {
  sucesso: { classe: 'text-sucesso', Icone: Check },
  pendente: { classe: 'text-alerta', Icone: Clock },
  negada: { classe: 'text-erro', Icone: X },
  neutra: { classe: 'rounded-full bg-surface-2 px-2 text-texto-2', Icone: null },
  /** Dourado: só para marcar a própria pessoa. */
  voce: { classe: 'rounded-full bg-dourado-suave px-2 text-dourado-texto', Icone: null },
} as const;

/** Situação curta ao lado de um item. A cor nunca vai sozinha: há sempre ícone ou texto. */
export function Etiqueta({ tipo, children }: { tipo: keyof typeof TIPOS; children: ReactNode }) {
  const { classe, Icone } = TIPOS[tipo];
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 text-[14px] leading-6 font-semibold whitespace-nowrap ${classe}`}>
      {Icone && <Icone size={16} aria-hidden />}
      {children}
    </span>
  );
}
