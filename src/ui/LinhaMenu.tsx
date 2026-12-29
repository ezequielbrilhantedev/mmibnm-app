import { ChevronRight, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

const LINHA = 'flex min-h-14 w-full items-center gap-4 border-b border-borda py-2 text-left text-corpo font-semibold group-last:border-b-0';

/** Item de lista que abre uma tela (`para`), faz uma ação (`onClick`) ou só mostra um controle à direita. */
export function LinhaMenu({
  Icone,
  rotulo,
  descricao,
  para,
  onClick,
  lado,
  perigosa,
}: {
  Icone?: LucideIcon;
  rotulo: string;
  descricao?: string;
  para?: string;
  onClick?: () => void;
  /** Controle ou marca à direita. Sem ele, quem abre tela mostra a seta. */
  lado?: ReactNode;
  perigosa?: boolean;
}) {
  const conteudo = (
    <>
      {Icone && <Icone size={24} aria-hidden className={`shrink-0 ${perigosa ? '' : 'text-primaria'}`} />}
      <span className="min-w-0 flex-1">
        {rotulo}
        {descricao && <span className="block text-legenda text-texto-2">{descricao}</span>}
      </span>
      {lado ?? (para && <ChevronRight size={20} aria-hidden className="shrink-0 text-apoio" />)}
    </>
  );
  const classe = `${LINHA} ${perigosa ? 'text-erro' : ''}`;
  return (
    <li className="group">
      {para ? (
        <Link to={para} className={classe}>
          {conteudo}
        </Link>
      ) : onClick ? (
        <button type="button" onClick={onClick} className={classe}>
          {conteudo}
        </button>
      ) : (
        <div className={classe}>{conteudo}</div>
      )}
    </li>
  );
}

export function GrupoMenu({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-1 text-sobretitulo uppercase text-texto-2">{titulo}</h2>
      <ul>{children}</ul>
    </section>
  );
}
