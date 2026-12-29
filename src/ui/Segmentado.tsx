/** Escolha única entre poucas opções, sempre todas à vista. */
export function Segmentado<T extends string>({
  opcoes,
  valor,
  aoMudar,
  rotulo,
}: {
  opcoes: { valor: T; rotulo: string }[];
  valor: T;
  aoMudar: (v: T) => void;
  rotulo: string;
}) {
  return (
    <div role="group" aria-label={rotulo} className="flex w-full rounded-[14px] bg-surface-2 p-1">
      {opcoes.map((o) => {
        const ativo = o.valor === valor;
        return (
          <button
            key={o.valor}
            type="button"
            aria-pressed={ativo}
            onClick={() => aoMudar(o.valor)}
            className={`h-11 flex-auto rounded-[10px] px-2 text-[15px] leading-5 whitespace-nowrap transition-colors ${
              ativo ? 'bg-elevado font-bold text-texto shadow-[0_1px_2px_rgba(27,31,28,0.12)]' : 'font-semibold text-texto-2 hover:text-texto'
            }`}
          >
            {o.rotulo}
          </button>
        );
      })}
    </div>
  );
}
