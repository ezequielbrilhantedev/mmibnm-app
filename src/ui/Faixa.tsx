import { RefreshCw, WifiOff } from 'lucide-react';

const TIPOS = {
  offline: { classe: 'min-h-11 bg-surface-2 text-texto-2', Icone: WifiOff },
  versao: { classe: 'min-h-16 bg-primaria-suave text-primaria', Icone: RefreshCw },
} as const;

/** Aviso que ocupa a largura toda, no topo, enquanto a situação durar. */
export function Faixa({ tipo, texto, acao }: { tipo: keyof typeof TIPOS; texto: string; acao?: { rotulo: string; fazer: () => void } }) {
  const { classe, Icone } = TIPOS[tipo];
  return (
    <div role="status" className={`flex items-center gap-3 px-4 py-2.5 text-[14px] leading-5 font-semibold ${classe}`}>
      <Icone size={acao ? 24 : 18} aria-hidden className="shrink-0" />
      <span className="min-w-0 flex-1">{texto}</span>
      {acao && (
        <button type="button" onClick={acao.fazer} className="min-h-11 rounded-[10px] bg-primaria px-4 text-[15px] font-bold text-sobre-primaria">
          {acao.rotulo}
        </button>
      )}
    </div>
  );
}
