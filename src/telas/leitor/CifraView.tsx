import { Fragment, type MouseEvent } from 'react';
import { linhaTemAcorde, textoDaLinha, type Cifra, type Linha } from '../../core/cifra/cifra';

export type Modo = 'cifra' | 'letra';

function LinhaComAcordes({ linha }: { linha: Linha }) {
  return (
    <div className="cifra-linha">
      {linha.map((palavra, i) => (
        <span key={i} className="cifra-palavra">
          {palavra.map((s, j) => {
            const meioDaPalavra = j < palavra.length - 1 && s.texto !== '';
            return (
              <span key={j} className="cifra-seg">
                {s.acorde ? (
                  <span className="cifra-acorde cursor-pointer" data-acorde={s.acorde}>
                    {s.acorde}
                  </span>
                ) : (
                  <span className="cifra-acorde" aria-hidden>
                    {' '}
                  </span>
                )}
                <span className="cifra-texto">
                  <span>{s.texto || '​'}</span>
                  {meioDaPalavra && (
                    <span className="cifra-hifen" aria-hidden>
                      <span>-</span>
                    </span>
                  )}
                </span>
              </span>
            );
          })}
        </span>
      ))}
    </div>
  );
}

/**
 * Desenha a cifra ou só a letra. Estrofes numeradas, coro destacado.
 * Tocar num acorde chama `aoTocarAcorde` (abre o sheet de acordes nele).
 */
export function CifraView({
  cifra,
  modo,
  tamanho,
  aoTocarAcorde,
}: {
  cifra: Cifra;
  modo: Modo;
  tamanho: number;
  aoTocarAcorde?: (acorde: string) => void;
}) {
  const clique = (e: MouseEvent) => {
    const alvo = (e.target as HTMLElement).closest<HTMLElement>('[data-acorde]');
    if (alvo?.dataset.acorde) aoTocarAcorde?.(alvo.dataset.acorde);
  };
  return (
    <div style={{ fontSize: tamanho }} onClick={clique} className="flex flex-col gap-6">
      {cifra.partes.map((parte, i) => (
        <section
          key={i}
          aria-label={parte.rotulo}
          className={parte.tipo === 'coro' ? '-mx-3 rounded-2xl bg-surface-2 px-3 py-3' : ''}
        >
          <h3 className="mb-2 text-sobretitulo uppercase text-texto-2" style={{ fontSize: 12 }}>
            {parte.rotulo}
          </h3>
          <div className={`flex flex-col ${modo === 'cifra' ? 'gap-2' : 'gap-1'}`}>
            {parte.linhas.map((linha, k) => (
              <Fragment key={k}>
                {modo === 'cifra' && linhaTemAcorde(linha) ? (
                  <LinhaComAcordes linha={linha} />
                ) : (
                  <p className="leading-[1.45]">{textoDaLinha(linha)}</p>
                )}
              </Fragment>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
