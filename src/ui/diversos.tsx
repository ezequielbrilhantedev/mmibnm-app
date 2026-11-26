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

/** Estado vazio: diz o que vai acontecer e oferece um caminho. */
export function Vazio({ titulo, texto, acao }: { titulo: string; texto?: string; acao?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-2 rounded-2xl border border-dashed border-borda p-5">
      <p className="text-subtitulo">{titulo}</p>
      {texto && <p className="text-corpo text-texto-2">{texto}</p>}
      {acao && <div className="mt-2">{acao}</div>}
    </div>
  );
}

/** Esqueleto: mesma forma do conteúdo, sem animação agressiva. */
export function Esqueleto({ linhas = 3, className = '' }: { linhas?: number; className?: string }) {
  return (
    <div className={`flex flex-col gap-3 ${className}`} aria-busy="true" aria-label="Carregando">
      {Array.from({ length: linhas }, (_, i) => (
        <div key={i} className="h-14 rounded-xl bg-surface-2" style={{ opacity: 1 - i * 0.18 }} />
      ))}
    </div>
  );
}

export function ErroCarregar({ erro, tentar }: { erro: unknown; tentar?: () => void }) {
  return (
    <div role="alert" className="rounded-2xl border border-erro/30 bg-surface p-4">
      <p className="font-bold text-erro">Não foi possível carregar</p>
      <p className="mt-1 text-legenda text-texto-2">{erro instanceof Error ? erro.message : 'Tente de novo em instantes.'}</p>
      {tentar && (
        <button type="button" onClick={tentar} className="mt-3 min-h-11 font-bold text-primaria">
          Tentar de novo
        </button>
      )}
    </div>
  );
}

/** Tom do culto em destaque; traço quando não definido. */
export function SeloTom({ tom }: { tom: string }) {
  return (
    <span
      className={`inline-flex min-w-9 items-center justify-center rounded-lg px-2 py-1 text-[15px] font-extrabold ${
        tom ? 'bg-primaria-suave text-primaria' : 'text-apoio'
      }`}
      aria-label={tom ? `Tom ${tom}` : 'Sem tom definido'}
    >
      {tom || '—'}
    </span>
  );
}
