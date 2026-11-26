import { ChevronRight, CirclePlay, Clock, MessageCircle, Radio } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { dataLonga, diaCurto, fazAniversario, fimDaSemana, partes, periodoCurto, saudacao } from '../core/calendario';
import { useAoVivo, useCultos, useMembros, usePecas, usePresencas, useSemana, useSessao } from '../data/consultas';
import type { Culto, Setlist } from '../data/tipos';
import { BarraTopo } from '../ui/BarraTopo';
import { Botao } from '../ui/Botao';
import { Avatar, Cartao, ErroCarregar, Esqueleto, Logo, Sobretitulo } from '../ui/diversos';
import { PresencaSheet, textoPresenca } from './PresencaSheet';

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
  const aoVivo = useAoVivo();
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
  const eventoAoVivo = atual?.eventos.find((e) => e.id === aoVivo.eventoId);
  const mostrarAoVivo = aoVivo.ativo && aoVivo.ref && aoVivo.conduzidoPor?.id !== eu?.id;

  return (
    <>
      <BarraTopo titulo={`${saudacao()}, ${primeiroNome}`} antes={<Logo tamanho={40} />} />

      <div className="flex flex-col gap-4">
        {mostrarAoVivo && (
          <button
            type="button"
            onClick={() => navegar(`/ler/${aoVivo.ref}?aovivo=1`)}
            className="flex items-center gap-3 rounded-2xl bg-dourado p-4 text-left text-[#3a2c00]"
          >
            <Radio size={24} aria-hidden />
            <span className="flex-1">
              <span className="block text-subtitulo">Ao vivo agora</span>
              <span className="block text-legenda">
                {aoVivo.conduzidoPor?.nome} conduz {eventoAoVivo ? `o ${eventoAoVivo.nome}` : 'o louvor'}
              </span>
            </span>
            <span className="rounded-xl bg-[#3a2c00] px-4 py-2.5 font-bold text-dourado">Entrar</span>
          </button>
        )}

        {semana.isLoading ? (
          <Esqueleto linhas={2} />
        ) : semana.error ? (
          <ErroCarregar erro={semana.error} tentar={() => void semana.refetch()} />
        ) : atual ? (
          <Cartao className="p-5">
            <Sobretitulo>Esta semana · {periodoCurto(atual.inicio, atual.fim)}</Sobretitulo>
            <h2 className="mt-2 text-titulo">{atual.tema || 'Setlist da semana'}</h2>
            <p className="mt-1 text-[15px] text-texto-2">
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
          <Cartao className="p-5">
            <h2 className="text-subtitulo">O setlist desta semana ainda não saiu</h2>
            <p className="mt-2 text-corpo text-texto-2">
              Quando o líder publicar, você recebe um aviso. Enquanto isso, dá para ensaiar pelo Repertório.
            </p>
            {semana.anterior && (
              <Botao variante="secundario" className="mt-4" onClick={() => navegar('/setlist?semana=anterior')}>
                Ver a semana passada
              </Botao>
            )}
          </Cartao>
        )}

        {minhaEscala && (
          <Cartao className="p-5">
            <p className="flex items-center gap-2 text-sobretitulo uppercase text-dourado-texto">
              <span className="size-2 rounded-full bg-dourado" aria-hidden /> Você está na escala
            </p>
            <h2 className="mt-2 text-subtitulo">
              {minhaEscala.funcao} · {minhaEscala.culto.nome}
            </h2>
            <p className="mt-1 flex items-center gap-1.5 text-[15px] text-texto-2">
              {dataLonga(minhaEscala.culto.data)} · <Clock size={15} aria-hidden /> {textoPresenca(minhaPresenca)}
            </p>
            <Botao variante="secundario" largo className="mt-4" onClick={() => setPresencaAberta(true)}>
              {minhaPresenca ? 'Alterar presença' : 'Confirmar presença'}
            </Botao>
          </Cartao>
        )}

        {proximosEventos.length > 0 && (
          <section aria-labelledby="proximos">
            <h2 id="proximos" className="mb-1 text-subtitulo">
              Próximos eventos
            </h2>
            <ul className="divide-y divide-borda">
              {proximosEventos.map((e) => (
                <li key={e.id}>
                  <Link to={`/setlist#${e.id}`} className="flex min-h-16 items-center gap-4 py-3">
                    <DataEmBloco iso={e.data} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[16px] font-bold">{e.nome}</span>
                      <span className="block truncate text-[14px] text-texto-2">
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
            <h2 id="aniversariantes" className="mb-2 text-subtitulo">
              Aniversariantes de hoje
            </h2>
            <ul className="flex flex-col gap-2">
              {aniversariantes.map((m) => (
                <li key={m.id} className="flex items-center gap-3">
                  <Avatar nome={m.nome} foto={m.fotoUrl} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold">{m.nome}</span>
                    <span className="block text-legenda text-texto-2">{[...m.vocais, ...m.instrumentos].join(', ')}</span>
                  </span>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(`Parabéns, ${m.nome.split(' ')[0]}! Deus abençoe sua vida. 🎉`)}`}
                    target="_blank"
                    rel="noopener"
                    className="flex min-h-11 items-center gap-1.5 rounded-xl px-3 font-bold text-primaria hover:bg-primaria-suave"
                  >
                    <MessageCircle size={18} aria-hidden /> Parabéns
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
    <span className="flex w-11 shrink-0 flex-col items-center leading-none" aria-hidden>
      <span className="text-[11px] font-bold text-texto-2">{diaCurto(iso)}</span>
      <span className="mt-1 text-[22px] font-extrabold">{partes(iso).dia}</span>
    </span>
  );
}
