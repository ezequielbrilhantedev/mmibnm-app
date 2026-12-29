import type { ReactNode } from 'react';

export function iniciais(nome: string): string {
  const p = nome.trim().split(/\s+/);
  return ((p[0]?.[0] ?? '') + (p.length > 1 ? (p[p.length - 1]?.[0] ?? '') : '')).toUpperCase();
}

/** Avatar com iniciais; anel dourado quando é "você". */
export function Avatar({ nome, foto, voce, tamanho = 44 }: { nome: string; foto?: string | null; voce?: boolean; tamanho?: number }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-primaria-suave font-bold text-primaria ${
        voce ? 'ring-2 ring-dourado ring-offset-2 ring-offset-bg' : ''
      }`}
      style={{ width: tamanho, height: tamanho, fontSize: tamanho * 0.36 }}
      aria-hidden
    >
      {foto ? <img src={foto} alt="" className="size-full object-cover" /> : iniciais(nome)}
    </span>
  );
}

export function Logo({ tamanho = 40 }: { tamanho?: number }) {
  return (
    <img
      src={`${import.meta.env.BASE_URL}icon-192.png`}
      alt="Ministério de Música IBNM"
      width={tamanho}
      height={tamanho}
      className="shrink-0 rounded-xl"
    />
  );
}

export function Cartao({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-borda bg-surface p-4 ${className}`}>{children}</section>;
}

export function Sobretitulo({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <p className={`text-sobretitulo uppercase text-texto-2 ${className}`}>{children}</p>;
}

/** Tom do culto em destaque; traço quando não definido. */
export function SeloTom({ tom }: { tom: string }) {
  return (
    <span
      className={`inline-flex min-w-11 items-center justify-center rounded-[10px] px-2 py-1.5 text-corpo font-extrabold ${
        tom ? 'bg-primaria-suave text-primaria' : 'text-texto-2'
      }`}
      aria-label={tom ? `Tom ${tom}` : 'Sem tom definido'}
    >
      {tom || '—'}
    </span>
  );
}
