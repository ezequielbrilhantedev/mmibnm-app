import { CircleAlert, Search, X } from 'lucide-react';
import { useId, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react';

const CAIXA =
  'w-full rounded-xl border bg-surface px-3.5 py-3 text-corpo text-texto outline-none placeholder:text-apoio focus:border-primaria focus:ring-1 focus:ring-primaria';

function Moldura({ id, rotulo, ajuda, erro, children }: { id: string; rotulo: string; ajuda?: string; erro?: string | null; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[14px] leading-5 font-semibold">
        {rotulo}
      </label>
      {children}
      {erro ? (
        <p id={`${id}-info`} role="alert" className="flex items-center gap-1.5 text-legenda text-erro">
          <CircleAlert size={16} aria-hidden className="shrink-0" /> {erro}
        </p>
      ) : (
        ajuda && (
          <p id={`${id}-info`} className="text-legenda text-texto-2">
            {ajuda}
          </p>
        )
      )}
    </div>
  );
}

interface Textos {
  rotulo: string;
  ajuda?: string;
  erro?: string | null;
}

/** Campo de texto com rótulo sempre visível. O erro substitui a ajuda. */
export function Campo({ rotulo, ajuda, erro, ...resto }: Textos & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <Moldura id={id} rotulo={rotulo} ajuda={ajuda} erro={erro}>
      <input
        id={id}
        aria-invalid={!!erro}
        aria-describedby={erro || ajuda ? `${id}-info` : undefined}
        className={`${CAIXA} min-h-13 ${erro ? 'border-erro ring-1 ring-erro' : 'border-borda-forte'}`}
        {...resto}
      />
    </Moldura>
  );
}

export function AreaDeTexto({ rotulo, ajuda, erro, ...resto }: Textos & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <Moldura id={id} rotulo={rotulo} ajuda={ajuda} erro={erro}>
      <textarea
        id={id}
        aria-invalid={!!erro}
        aria-describedby={erro || ajuda ? `${id}-info` : undefined}
        className={`${CAIXA} resize-none ${erro ? 'border-erro ring-1 ring-erro' : 'border-borda-forte'}`}
        {...resto}
      />
    </Moldura>
  );
}

/** Campo de busca: lupa à esquerda e "Limpar" quando há texto. */
export function CampoBusca({
  valor,
  aoMudar,
  rotulo,
  placeholder,
  className = '',
  ...resto
}: {
  valor: string;
  aoMudar: (v: string) => void;
  rotulo: string;
} & Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'aria-label'>) {
  return (
    <label
      className={`flex h-13 items-center gap-3 rounded-2xl bg-surface-2 pl-4 text-apoio ring-primaria focus-within:ring-2 ${valor ? 'pr-1' : 'pr-4'} ${className}`}
    >
      <Search size={20} className="shrink-0" aria-hidden />
      <input
        value={valor}
        onChange={(e) => aoMudar(e.target.value)}
        aria-label={rotulo}
        placeholder={placeholder ?? rotulo}
        enterKeyHint="search"
        className="h-full min-w-0 flex-1 bg-transparent text-corpo text-texto outline-none placeholder:text-apoio"
        {...resto}
      />
      {valor && (
        <button type="button" aria-label="Limpar busca" onClick={() => aoMudar('')} className="flex size-11 shrink-0 items-center justify-center">
          <X size={20} aria-hidden />
        </button>
      )}
    </label>
  );
}
