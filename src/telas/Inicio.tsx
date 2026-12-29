import { ChevronRight, CirclePlay, ListMusic, MessageCircle } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { dataLonga, diaCurto, fazAniversario, fimDaSemana, partes, periodoCurto, saudacao } from '../core/calendario';
import { useCultos, useMembros, usePecas, usePresencas, useSemana, useSessao } from '../data/consultas';
import type { Culto, Setlist } from '../data/tipos';
import { BarraTopo } from '../ui/BarraTopo';
import { Botao, classeBotao } from '../ui/Botao';
import { Avatar, Cartao, Logo, Sobretitulo } from '../ui/diversos';
import { ErroCarregar, Esqueleto, Vazio } from '../ui/estados';
import { EtiquetaPresenca, PresencaSheet } from './PresencaSheet';

function minhaEscalaDaSemana(cultos: Culto[], membroId: string | null, hoje: string) {
  if (!membroId) return null;
  const limite = fimDaSemana(hoje);
  for (const c of [...cultos].sort((a, b) => a.data.localeCompare(b.data))) {
    if (c.data < hoje || c.data > limite) continue;
    const a = c.atribuicoes.find((x) => x.membroId === membroId);
    if (a) return { culto: c, funcao: a.funcao };
  }
  return null;
}

function totalItens(s: Setlist) {
  return s.eventos.reduce((n, e) => n + e.itens.length, 0);
}

function plural(n: number, um: string, varios: string) {
  return `${n} ${n === 1 ? um : varios}`;
}

export function Inicio() {
  const { data: eu } = useSessao();
  const semana = useSemana();
  const cultos = useCultos();
  const presencas = usePresencas();
  const membros = useMembros();
  const navegar = useNavigate();
  const [presencaAberta, setPresencaAberta] = useState(false);

  const primeiroNome = eu?.nome.split(' ')[0] ?? '';
  const atual = semana.atual;

  // Cartão da escala: só existe quando você está escalado nesta semana.
  const minhaEscala = minhaEscalaDaSemana(cultos.data ?? [], eu?.id ?? null, semana.hoje);
  const minhaPresenca = presencas.data?.find((p) => p.membroId === eu?.id && p.cultoId === minhaEscala?.culto.id);

  const proximosEventos = (atual?.eventos ?? []).filter((e) => !e.concluido && e.data >= semana.hoje);
  const { pecas } = usePecas(proximosEventos.flatMap((e) => e.itens.map((i) => i.ref)));

  const aniversariantes = (membros.data ?? []).filter((m) => m.aprovado && fazAniversario(m.nascimento, semana.hoje));

  return (
    <>
      <BarraTopo titulo={`${saudacao()}, ${primeiroNome}`} antes={<Logo tamanho={40} />} />

      <div className="flex flex-col gap-4">
        {semana.isLoading ? (
          <Esqueleto linhas={2} />
        ) : semana.error ? (
          <ErroCarregar oQue="o setlist" tentar={() => void semana.refetch()} />
        ) : atual ? (
          <Cartao className="p-5">
            <Sobretitulo>Esta semana · {periodoCurto(atual.inicio, atual.fim)}</Sobretitulo>
            <h2 className="mt-2 text-titulo">{atual.tema || 'Setlist da semana'}</h2>
            <p className="mt-1 text-corpo text-texto-2">
              {[atual.textoBase, `${plural(totalItens(atual), 'música', 'músicas')} em ${plural(atual.eventos.length, 'evento', 'eventos')}`]
                .filter(Boolean)
                .join(' · ')}
            </p>
            <div className="mt-4 flex gap-3">
              <Botao className="flex-[1.4]" onClick={() => navegar('/setlist')}>
                Abrir setlist
              </Botao>
              {atual.youtube && (
                <Botao variante="secundario" className="flex-1" icone={<CirclePlay size={20} aria-hidden />} onClick={() => window.open(atual.youtube!, '_blank', 'noopener')}>
                  YouTube
                </Botao>
              )}
            </div>
          </Cartao>
        ) : (
          <Vazio
            Icone={ListMusic}
            titulo="O setlist desta semana ainda não saiu"
            texto="Quando o líder publicar, ele aparece aqui. Enquanto isso, dá para ensaiar pelo Repertório."
            acao={
              semana.anterior && (
                <Botao variante="secundario" onClick={() => navegar('/setlist?semana=anterior')}>
                  Ver a semana passada
                </Botao>
              )
            }
          />
        )}

        {minhaEscala && (
          <section className="rounded-[20px] bg-dourado-suave p-5">
            <p className="flex items-center justify-between gap-3 text-[14px] leading-6 font-bold text-dourado-texto">
              Você está na escala <EtiquetaPresenca presenca={minhaPresenca} />
            </p>
            <h2 className="mt-1 text-secao">
              {minhaEscala.funcao} · {minhaEscala.culto.nome}
            </h2>
            <p className="text-corpo text-texto-2">{dataLonga(minhaEscala.culto.data)}</p>
            <Botao variante="secundario" largo className="mt-4" onClick={() => setPresencaAberta(true)}>
              {minhaPresenca ? 'Mudar resposta' : 'Confirmar presença'}
            </Botao>
          </section>
        )}

        {proximosEventos.length > 0 && (
          <section aria-labelledby="proximos">
            <h2 id="proximos" className="mb-1 text-secao">
              Próximos eventos
            </h2>
            <ul className="divide-y divide-borda">
              {proximosEventos.map((e) => (
                <li key={e.id}>
                  <Link to={`/setlist#${e.id}`} className="flex min-h-16 items-center gap-4 py-3">
                    <DataEmBloco iso={e.data} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-subtitulo">{e.nome}</span>
                      <span className="block truncate text-legenda text-texto-2">
                        {e.itens.map((i) => pecas.get(i.ref)?.titulo).filter(Boolean).join(' · ') || `${e.itens.length} músicas`}
                      </span>
                    </span>
                    <ChevronRight size={20} className="text-apoio" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {aniversariantes.length > 0 && (
          <section aria-labelledby="aniversariantes">
            <h2 id="aniversariantes" className="mb-2 text-secao">
              Aniversário hoje
            </h2>
            <ul className="flex flex-col gap-2">
              {aniversariantes.map((m) => (
                <li key={m.id} className="flex items-center gap-3">
                  <Avatar nome={m.nome} foto={m.fotoUrl} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-subtitulo">{m.nome}</span>
                    <span className="block text-legenda text-texto-2">{[...m.vocais, ...m.instrumentos].join(', ')}</span>
                  </span>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(`Parabéns, ${m.nome.split(' ')[0]}! Deus abençoe sua vida. 🎉`)}`}
                    target="_blank"
                    rel="noopener"
                    className={classeBotao('terciario', '-mr-3 px-3')}
                  >
                    <MessageCircle size={20} aria-hidden /> Parabéns
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {presencaAberta && minhaEscala && (
        <PresencaSheet culto={minhaEscala.culto} funcao={minhaEscala.funcao} atual={minhaPresenca} aoFechar={() => setPresencaAberta(false)} />
      )}
    </>
  );
}

export function DataEmBloco({ iso }: { iso: string }) {
  return (
    <span className="w-10 shrink-0 text-center" aria-hidden>
      <span className="block text-[14px] leading-[18px] font-semibold text-texto-2">{diaCurto(iso)}</span>
      <span className="block text-[24px] leading-7 font-extrabold tracking-[-0.02em]">{partes(iso).dia}</span>
    </span>
  );
}
