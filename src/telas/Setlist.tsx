import { ChevronLeft, ListMusic } from 'lucide-react';
import { useEffect, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { dataCurta, periodoLongo } from '../core/calendario';
import { usePecas, useSemana } from '../data/consultas';
import type { Setlist } from '../data/tipos';
import { BarraTopo } from '../ui/BarraTopo';
import { Botao } from '../ui/Botao';
import { ErroCarregar, Esqueleto, Vazio } from '../ui/estados';
import { Etiqueta } from '../ui/Etiqueta';
import { Segmentado } from '../ui/Segmentado';
import { ItemRepertorio } from './ItemRepertorio';

type Qual = 'atual' | 'proxima' | 'anterior';

export function TelaSetlist() {
  const [params, setParams] = useSearchParams();
  const qual = (params.get('semana') as Qual) || 'atual';
  const semana = useSemana();
  const setlist = qual === 'proxima' ? semana.proximo : qual === 'anterior' ? semana.anterior : semana.atual;
  const mudar = (q: Qual) => setParams(q === 'atual' ? {} : { semana: q }, { replace: true });

  // Deslizar para o lado troca Esta semana / Próxima semana.
  const toque = useRef<{ x: number; y: number } | null>(null);

  return (
    <div
      onTouchStart={(e) => (toque.current = { x: e.touches[0]!.clientX, y: e.touches[0]!.clientY })}
      onTouchEnd={(e) => {
        const ini = toque.current;
        toque.current = null;
        if (!ini || qual === 'anterior') return;
        const dx = e.changedTouches[0]!.clientX - ini.x;
        const dy = e.changedTouches[0]!.clientY - ini.y;
        if (Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx)) return;
        mudar(dx < 0 ? 'proxima' : 'atual');
      }}
    >
      <BarraTopo titulo="Setlist" />
      {qual === 'anterior' ? (
        <Botao variante="terciario" className="-ml-5 mb-2" icone={<ChevronLeft size={20} aria-hidden />} onClick={() => mudar('atual')}>
          Voltar para esta semana
        </Botao>
      ) : (
        <Segmentado
          rotulo="Semana"
          valor={qual}
          aoMudar={mudar}
          opcoes={[
            { valor: 'atual', rotulo: 'Esta semana' },
            { valor: 'proxima', rotulo: 'Próxima semana' },
          ]}
        />
      )}

      <div className="mt-5">
        {semana.isLoading ? (
          <Esqueleto linhas={6} />
        ) : semana.error ? (
          <ErroCarregar oQue="o setlist" tentar={() => void semana.refetch()} />
        ) : setlist ? (
          <ConteudoSetlist setlist={setlist} />
        ) : qual === 'proxima' ? (
          <Vazio Icone={ListMusic} titulo="O próximo setlist ainda não foi publicado" texto="O líder ainda está montando a semana. Quando ficar pronta, ela aparece aqui." />
        ) : (
          <Vazio
            Icone={ListMusic}
            titulo="O setlist desta semana ainda não saiu"
            texto="Quando o líder publicar, ele aparece aqui. Enquanto isso, dá para ensaiar pelo Repertório."
            acao={
              semana.anterior && (
                <Botao variante="secundario" onClick={() => mudar('anterior')}>
                  Ver a semana passada
                </Botao>
              )
            }
          />
        )}
      </div>
    </div>
  );
}

function ConteudoSetlist({ setlist }: { setlist: Setlist }) {
  const refs = useMemo(() => setlist.eventos.flatMap((e) => e.itens.map((i) => i.ref)), [setlist]);
  const { pecas, carregando, erro } = usePecas(refs);

  // Link "Próximos eventos" do Início rola até o evento.
  useEffect(() => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (id && !carregando) document.getElementById(`evento-${id}`)?.scrollIntoView({ block: 'start' });
  }, [carregando]);

  return (
    <>
      <p className="text-[14px] leading-5 font-semibold text-texto-2">{periodoLongo(setlist.inicio, setlist.fim)}</p>
      <h2 className="mt-1 text-titulo">{setlist.tema || setlist.nome || 'Setlist'}</h2>
      {setlist.textoBase && <p className="mt-1 text-corpo text-texto-2">{setlist.textoBase}</p>}
      {erro && <ErroCarregar oQue="as músicas" />}

      <div className="mt-6 flex flex-col gap-7">
        {setlist.eventos.map((ev) => (
          <section key={ev.id} id={`evento-${ev.id}`} aria-labelledby={`t-${ev.id}`} className="scroll-mt-4">
            <header className="flex items-baseline gap-2.5 border-b border-borda pb-2">
              <h3 id={`t-${ev.id}`} className="text-secao">
                {ev.nome}
              </h3>
              <span className="text-legenda text-texto-2">{dataCurta(ev.data)}</span>
              {ev.concluido && (
                <span className="ml-auto">
                  <Etiqueta tipo="sucesso">Concluído</Etiqueta>
                </span>
              )}
            </header>
            {carregando ? (
              <Esqueleto linhas={ev.itens.length || 1} className="mt-3" />
            ) : (
              <ul className="divide-y divide-borda">
                {ev.itens.map((item) => {
                  const peca = pecas.get(item.ref);
                  if (!peca) return null;
                  return (
                    <li key={item.id}>
                      <ItemRepertorio
                        peca={peca}
                        tom={item.tom}
                        para={`/ler/${item.ref}?setlist=${setlist.id}&evento=${ev.id}`}
                        extra={peca.tipo === 'hino' && peca.subtitulo.includes('·') ? `${peca.origem} · ${peca.subtitulo.split(' · ')[1]}` : undefined}
                      />
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        ))}
      </div>
    </>
  );
}
