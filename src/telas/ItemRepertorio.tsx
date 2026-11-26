import { CirclePlay, FileMusic, Guitar, Headphones, Music } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Peca } from '../data/tipos';
import { SeloTom } from '../ui/diversos';

/** Item de lista: número ou ícone do tipo, título, origem + recursos, tom à direita. */
export function ItemRepertorio({
  peca,
  para,
  tom,
  mostrarTom = true,
  extra,
}: {
  peca: Peca;
  para: string;
  tom?: string;
  mostrarTom?: boolean;
  extra?: string;
}) {
  return (
    <Link to={para} className="flex min-h-16 items-center gap-3 py-2.5">
      <span
        className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-[15px] font-extrabold text-primaria"
        aria-hidden
      >
        {peca.numero ?? <Music size={20} />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[16px] font-bold">{peca.titulo}</span>
        <span className="flex items-center gap-1.5 text-[14px] text-texto-2">
          <span className="truncate">{extra ?? peca.origem}</span>
          <Recursos peca={peca} />
        </span>
      </span>
      {mostrarTom && <SeloTom tom={tom ?? ''} />}
    </Link>
  );
}

function Recursos({ peca }: { peca: Peca }) {
  const r: { Icone: typeof Guitar; nome: string }[] = [];
  if (peca.partes.length) r.push({ Icone: Guitar, nome: 'cifra' });
  if (peca.temAudio) r.push({ Icone: Headphones, nome: 'áudio' });
  if (peca.partituraUrl) r.push({ Icone: FileMusic, nome: 'partitura' });
  if (peca.youtube) r.push({ Icone: CirclePlay, nome: 'YouTube' });
  if (!r.length) return null;
  return (
    <span className="flex shrink-0 items-center gap-1 text-apoio" aria-label={`Tem ${r.map((x) => x.nome).join(', ')}`}>
      {r.map(({ Icone, nome }) => (
        <Icone key={nome} size={13} aria-hidden />
      ))}
    </span>
  );
}
