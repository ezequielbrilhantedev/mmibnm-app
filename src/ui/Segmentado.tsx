export function Segmentado<T extends string>({
  opcoes,
  valor,
  aoMudar,
  rotulo,
  compacto,
}: {
  opcoes: { valor: T; rotulo: string }[];
  valor: T;
  aoMudar: (v: T) => void;
  rotulo: string;
  compacto?: boolean;
}) {
  return (
    <div role="tablist" aria-label={rotulo} className="inline-flex w-full rounded-xl bg-surface-2 p-1">
      {opcoes.map((o) => {
        const ativo = o.valor === valor;
        return (
          <button
            key={o.valor}
            role="tab"
            type="button"
            aria-selected={ativo}
            onClick={() => aoMudar(o.valor)}
            className={`flex-1 rounded-lg font-bold whitespace-nowrap transition-colors ${compacto ? 'min-h-10 px-2 text-[14px]' : 'min-h-11 px-3 text-[15px]'} ${
              ativo ? 'bg-surface text-texto shadow-sm' : 'text-texto-2 hover:text-texto'
            }`}
          >
            {o.rotulo}
          </button>
        );
      })}
    </div>
  );
}
