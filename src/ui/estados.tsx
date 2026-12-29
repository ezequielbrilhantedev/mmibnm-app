import { RefreshCw, TriangleAlert, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Botao } from './Botao';

/** Estado vazio: diz o que vai acontecer e oferece um caminho. */
export function Vazio({ Icone, titulo, texto, acao }: { Icone: LucideIcon; titulo: string; texto?: string; acao?: ReactNode }) {
  return (
    <section className="flex flex-col items-start gap-5 py-6">
      <Icone size={40} aria-hidden className="text-primaria" />
      <div>
        <h2 className="text-titulo text-balance">{titulo}</h2>
        {texto && <p className="mt-1.5 text-corpo text-texto-2">{texto}</p>}
      </div>
      {acao}
    </section>
  );
}

/** Falha ao buscar dados. `oQue` completa a frase: "o setlist", "a escala". */
export function ErroCarregar({ oQue, tentar }: { oQue: string; tentar?: () => void }) {
  return (
    <div role="alert">
      <Vazio
        Icone={TriangleAlert}
        titulo={`Não deu para carregar ${oQue}`}
        texto="Confira sua internet e tente de novo. Se continuar, avise um ADM do ministério."
        acao={
          tentar && (
            <Botao icone={<RefreshCw size={20} aria-hidden />} onClick={tentar}>
              Tentar de novo
            </Botao>
          )
        }
      />
    </div>
  );
}

/** Mesma forma da lista que vai aparecer, sem animação. */
export function Esqueleto({ linhas = 3, className = '' }: { linhas?: number; className?: string }) {
  return (
    <div className={className} aria-busy="true" aria-label="Carregando">
      {Array.from({ length: linhas }, (_, i) => (
        <div key={i} className="flex h-18 items-center gap-3.5">
          <span className="size-12 shrink-0 rounded-xl bg-esqueleto" />
          <span className="flex flex-1 flex-col gap-2.5">
            <span className="h-3.5 rounded-lg bg-esqueleto" style={{ width: `${66 - (i % 3) * 10}%` }} />
            <span className="h-2.5 w-[36%] rounded-lg bg-esqueleto" />
          </span>
          <span className="h-9 w-11 shrink-0 rounded-[10px] bg-esqueleto" />
        </div>
      ))}
    </div>
  );
}
