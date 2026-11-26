import { ChevronDown, ChevronLeft, ChevronRight, EllipsisVertical, Pause, Play, Radio, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { distanciaEntreTons, normalizarSemitons, transporTom } from '../../core/cifra/acorde';
import { acordesDaCifra, cifraEmTexto, lerCifra, transporCifra } from '../../core/cifra/cifra';
import { posicaoNoSetlist } from '../../core/setlist';
import { aplicarTema, usePreferencia, useTema } from '../../app/preferencias';
import { fonte } from '../../data';
import {
  useAcompanhando,
  useAlternarFavorito,
  useAoVivo,
  useFavoritos,
  usePeca,
  usePecas,
  useSessao,
  useSetlists,
} from '../../data/consultas';
import { temSecao, type ItemSetlist, type Ref } from '../../data/tipos';
import { BotaoIcone } from '../../ui/Botao';
import { ErroCarregar, Esqueleto } from '../../ui/diversos';
import { useToast } from '../../ui/Toast';
import { CifraView, type Modo } from './CifraView';
import { useRecolherAoRolar, useRolagemAutomatica, useTelaLigada } from './hooks';
import { AcordesSheet, ExibicaoSheet, FonteSheet, MaisSheet, TomSheet } from './Sheets';

type SheetAberto = 'tom' | 'fonte' | 'mais' | 'acordes' | 'exibicao' | null;

export default function Leitor() {
  const { ref = '' } = useParams<{ ref: Ref }>();
  const [params] = useSearchParams();
  const navegar = useNavigate();
  const toast = useToast();

  const setlistId = params.get('setlist');
  const eventoParam = params.get('evento');
  const palco = params.get('palco') === '1';
  const querAcompanhar = params.get('aovivo') === '1';

  const { data: eu } = useSessao();
  const { peca, carregando, erro } = usePeca(ref);
  const setlists = useSetlists();
  const aoVivo = useAoVivo();
  const favoritos = useFavoritos();
  const alternarFavorito = useAlternarFavorito();

  // ---------------- papel no Ao vivo
  const souLider = aoVivo.ativo && aoVivo.conduzidoPor?.id === eu?.id;
  const acompanhando = querAcompanhar && aoVivo.ativo && !souLider;
  const pessoas = useAcompanhando(souLider);
  useEffect(() => fonte.anunciarAcompanhando(acompanhando), [acompanhando]);

  // ---------------- contexto do setlist ("5 de 6 · Culto da noite")
  const contextoSetlistId = acompanhando || souLider ? aoVivo.setlistId : setlistId;
  const contextoEventoId = acompanhando || souLider ? aoVivo.eventoId : eventoParam;
  const setlist = setlists.data?.find((s) => s.id === contextoSetlistId) ?? null;
  const posicao = useMemo(
    () => (setlist ? posicaoNoSetlist<ItemSetlist>(setlist.eventos, (i) => i.ref === ref, contextoEventoId ?? undefined) : null),
    [setlist, ref, contextoEventoId],
  );
  const vizinhos = useMemo(() => [posicao?.anterior?.item.ref, posicao?.proximo?.item.ref].filter(Boolean) as Ref[], [posicao]);
  const { pecas: pecasVizinhas } = usePecas(vizinhos);
  const proximaPeca = posicao?.proximo ? pecasVizinhas.get(posicao.proximo.item.ref) : undefined;

  // ---------------- tom: culto (definido pelo líder) e pessoal (só deste aparelho)
  const tomOriginal = peca?.tom ?? '';
  const tomCulto = posicao?.item.tom ?? '';
  const semitonsCulto = tomCulto && tomOriginal ? distanciaEntreTons(tomOriginal, tomCulto) : 0;
  const [tomPessoal, setTomPessoal] = usePreferencia<number | null>(`mm:tom:${ref}`, null);
  const semitons = normalizarSemitons(tomPessoal ?? semitonsCulto);
  const tomAtual = tomOriginal ? transporTom(tomOriginal, semitons) : '';
  const temTomPessoal = tomPessoal !== null && normalizarSemitons(tomPessoal) !== semitonsCulto;

  const cifra = useMemo(() => (peca ? transporCifra(lerCifra(peca.partes), semitons, tomOriginal) : null), [peca, semitons, tomOriginal]);
  const acordes = useMemo(() => (cifra ? acordesDaCifra(cifra) : []), [cifra]);

  // ---------------- preferências de leitura
  const [modo, setModo] = usePreferencia<Modo>('mm:modo', 'cifra');
  const [tamanho, setTamanho] = usePreferencia<number>('mm:fonte', 19);
  const [velocidade, setVelocidade] = usePreferencia<number>('mm:rolagem', 28);
  const [telaLigadaPref, setTelaLigadaPref] = usePreferencia<boolean>('mm:tela-ligada', false);
  const [tema, setTema] = useTema();
  // A rolagem pertence à música: trocar de música para a rolagem sozinha.
  const [rolandoEm, setRolandoEm] = useState<Ref | null>(null);
  const rolando = rolandoEm === ref;
  const setRolando = (v: boolean) => setRolandoEm(v ? ref : null);
  const [sheet, setSheet] = useState<SheetAberto>(null);
  const [acordeFoco, setAcordeFoco] = useState<string | null>(null);
  const [recolhido, setRecolhido] = useState(false);
  const [controlesPalco, setControlesPalco] = useState(false);

  useTelaLigada(rolando || palco || telaLigadaPref || acompanhando || souLider);
  useRolagemAutomatica(rolando, velocidade, () => {
    setRolando(false);
    toast('Fim da música');
  });
  useRecolherAoRolar(setRecolhido);

  // Modo palco é sempre escuro; ao sair, volta o tema escolhido.
  useEffect(() => {
    if (!palco) return;
    document.documentElement.dataset.theme = 'dark';
    return () => aplicarTema(tema);
  }, [palco, tema]);

  // Trocar de música volta ao topo.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [ref]);

  // ---------------- navegação
  const irPara = useCallback(
    (destino: Ref, eventoId: string | null) => {
      const q = new URLSearchParams();
      if (setlist) q.set('setlist', setlist.id);
      if (eventoId) q.set('evento', eventoId);
      if (palco) q.set('palco', '1');
      if (querAcompanhar) q.set('aovivo', '1');
      navegar(`/ler/${destino}?${q}`, { replace: true });
    },
    [setlist, palco, querAcompanhar, navegar],
  );

  // Acompanhando: a música troca sozinha quando o líder troca.
  useEffect(() => {
    if (!acompanhando || !aoVivo.ref || aoVivo.ref === ref) return;
    irPara(aoVivo.ref, aoVivo.eventoId);
  }, [acompanhando, aoVivo.ref, aoVivo.eventoId, ref, irPara]);
  const estavaAoVivo = useRef(false);
  useEffect(() => {
    if (querAcompanhar && estavaAoVivo.current && !aoVivo.ativo) toast('O Ao vivo terminou.');
    estavaAoVivo.current = aoVivo.ativo;
  }, [aoVivo.ativo, querAcompanhar, toast]);

  const conduzirPara = useCallback(
    async (destino: Ref, eventoId: string | null) => {
      try {
        await fonte.conduzir(destino, setlist?.id ?? null, eventoId);
        irPara(destino, eventoId);
      } catch (e) {
        toast((e as Error).message);
      }
    },
    [setlist, irPara, toast],
  );

  const anterior = () => posicao?.anterior && (souLider ? conduzirPara : irPara)(posicao.anterior.item.ref, posicao.anterior.evento.id);
  const proxima = () => posicao?.proximo && (souLider ? conduzirPara : irPara)(posicao.proximo.item.ref, posicao.proximo.evento.id);

  // Deslizar para o lado = Anterior / Próxima (quem acompanha não navega sozinho).
  const toque = useRef<{ x: number; y: number } | null>(null);
  const aoSoltar = (x: number, y: number) => {
    const ini = toque.current;
    toque.current = null;
    if (!ini || acompanhando) return;
    const dx = x - ini.x;
    if (Math.abs(dx) < 80 || Math.abs(y - ini.y) > Math.abs(dx) * 0.6) return;
    if (dx < 0) proxima();
    else anterior();
  };

  const voltar = () => (window.history.length > 1 ? navegar(-1) : navegar('/'));
  const favorito = (favoritos.data ?? []).includes(ref);
  const podeConduzir = temSecao(eu, 'playlist') || temSecao(eu, 'hinos');

  const compartilhar = async () => {
    if (!cifra || !peca) return;
    const texto = cifraEmTexto(cifra, {
      titulo: peca.titulo,
      subtitulo: [peca.subtitulo, tomAtual && `Tom ${tomAtual}`].filter(Boolean).join(' · '),
      comAcordes: modo === 'cifra',
    });
    window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
  };

  const encerrar = async () => {
    if (!window.confirm('Encerrar o Ao vivo para todos?')) return;
    await fonte.encerrarAoVivo();
    toast('Ao vivo encerrado');
  };

  // ---------------- estados de carregamento
  if (carregando)
    return (
      <div className="mx-auto max-w-[640px] px-4 pt-16">
        <Esqueleto linhas={8} />
      </div>
    );
  if (erro || !peca || !cifra)
    return (
      <div className="mx-auto max-w-[640px] px-4 pt-6">
        <BotaoIcone rotulo="Voltar" onClick={voltar}>
          <ChevronLeft aria-hidden />
        </BotaoIcone>
        {erro ? <ErroCarregar erro={erro} /> : <ErroCarregar erro={new Error('Esta música não foi encontrada.')} />}
      </div>
    );

  const tamanhoTexto = palco ? Math.max(tamanho + 6, 26) : tamanho;
  const mostrarControles = !palco || controlesPalco;

  return (
    <div className="min-h-dvh bg-bg">
      {/* Faixas do Ao vivo */}
      <div className="sticky top-0 z-40">
        {acompanhando && (
          <div className="flex items-center gap-3 bg-dourado px-4 py-2.5 text-[#3a2c00] pt-seguro">
            <Radio size={18} aria-hidden />
            <span className="flex-1 text-[14px] font-bold">Ao vivo · conduzido por {aoVivo.conduzidoPor?.nome}</span>
            <button type="button" className="min-h-10 rounded-lg px-3 font-bold" onClick={() => navegar(`/ler/${ref}`, { replace: true })}>
              Sair
            </button>
          </div>
        )}
        {souLider && (
          <div className="flex items-center gap-3 bg-primaria px-4 py-2.5 text-sobre-primaria pt-seguro">
            <Radio size={18} aria-hidden />
            <span className="flex-1">
              <span className="block text-[14px] font-bold">Você está conduzindo</span>
              <span className="block text-[12px] opacity-85">{pessoas} pessoas acompanhando</span>
            </span>
            <button type="button" className="min-h-10 rounded-lg bg-sobre-primaria/15 px-3 font-bold" onClick={encerrar}>
              Encerrar
            </button>
          </div>
        )}
      </div>

      {/* Topo: voltar, título, número e "⋯" (exibição). Recolhe ao rolar. */}
      <header
        className={`sticky z-30 border-b border-transparent bg-bg/95 backdrop-blur transition-transform duration-200 ${acompanhando || souLider ? 'top-[52px]' : 'top-0'} ${
          recolhido && !palco ? '-translate-y-full' : ''
        }`}
      >
        <div className="mx-auto flex max-w-[640px] items-center gap-1 px-2 pt-2 pt-seguro">
          <BotaoIcone rotulo="Voltar" onClick={palco ? () => irSemPalco() : voltar}>
            {palco ? <X aria-hidden /> : <ChevronLeft aria-hidden />}
          </BotaoIcone>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-subtitulo">{peca.titulo}</h1>
            <p className="truncate text-legenda text-texto-2">{palco ? 'Tela sempre ligada' : peca.subtitulo}</p>
          </div>
          {!palco && (
            <BotaoIcone rotulo="Opções de exibição" onClick={() => setSheet('exibicao')}>
              <EllipsisVertical aria-hidden />
            </BotaoIcone>
          )}
        </div>
        {posicao && !palco && (
          <div className="mx-auto max-w-[640px] px-4 pb-2">
            <div className="flex items-center gap-3 text-[13px]">
              <span className="font-extrabold">
                {posicao.posicao} de {posicao.total}
              </span>
              <span className="truncate text-texto-2">{posicao.evento.nome}</span>
              <span className="h-1 flex-1 overflow-hidden rounded-full bg-surface-2" aria-hidden>
                <span className="block h-full rounded-full bg-primaria" style={{ width: `${(posicao.posicao / posicao.total) * 100}%` }} />
              </span>
            </div>
          </div>
        )}
      </header>

      <main
        className={`mx-auto max-w-[640px] px-4 pt-3 ${palco ? 'pb-48' : 'pb-52'}`}
        onTouchStart={(e) => (toque.current = { x: e.touches[0]!.clientX, y: e.touches[0]!.clientY })}
        onTouchEnd={(e) => aoSoltar(e.changedTouches[0]!.clientX, e.changedTouches[0]!.clientY)}
        onClick={() => {
          if (!palco) return;
          setControlesPalco(true);
          window.setTimeout(() => setControlesPalco(false), 3000);
        }}
      >
        {temTomPessoal && (
          <p className="mb-3 inline-flex rounded-full bg-dourado-suave px-3 py-1 text-[13px] font-bold text-dourado-texto">
            Seu tom {tomAtual} · {tomCulto ? `culto ${tomCulto}` : `original ${tomOriginal}`}
          </p>
        )}
        {acompanhando && <p className="mb-3 text-legenda text-texto-2">O líder troca a música para todos. Tom e fonte são só seus.</p>}

        <CifraView
          cifra={cifra}
          modo={modo}
          tamanho={tamanhoTexto}
          aoTocarAcorde={(a) => {
            setAcordeFoco(a);
            setSheet('acordes');
          }}
        />

        {peca.creditos.length > 0 && (
          <details className="group mt-8 border-t border-borda pt-4">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-[15px] text-texto-2">
              Autoria, tradução e melodia
              <ChevronDown size={18} className="transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <ul className="mt-2 flex flex-col gap-1 text-legenda text-texto-2">
              {peca.creditos.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </details>
        )}
        {palco && <p className="mt-8 text-center text-legenda text-texto-2">Toque na letra para mostrar os controles</p>}
      </main>

      {/* Barra inferior: tudo do culto no alcance do polegar */}
      <footer className="fixed inset-x-0 bottom-0 z-30 border-t border-borda bg-bg/97 backdrop-blur pb-seguro">
        <div className="mx-auto max-w-[640px] px-3 pt-2 pb-2">
          {rolando && (
            <div className="mb-2 flex items-center justify-center gap-2 text-[13px] font-bold">
              <button type="button" className="size-10 rounded-full border border-borda" aria-label="Mais devagar" onClick={() => setVelocidade(Math.max(8, velocidade - 6))}>
                −
              </button>
              <span className="w-28 text-center">Velocidade {Math.round(velocidade / 6)}</span>
              <button type="button" className="size-10 rounded-full border border-borda" aria-label="Mais rápido" onClick={() => setVelocidade(Math.min(120, velocidade + 6))}>
                +
              </button>
            </div>
          )}

          {souLider && posicao?.proximo ? (
            <button
              type="button"
              onClick={proxima}
              className="mb-2 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primaria px-4 font-bold text-sobre-primaria"
            >
              <span className="shrink-0">Próxima para todos ·</span>
              <span className="truncate">{proximaPeca ? rotuloPeca(proximaPeca.numero, proximaPeca.titulo) : '…'}</span>
              <ChevronRight size={18} className="shrink-0" aria-hidden />
            </button>
          ) : (
            posicao &&
            !acompanhando &&
            (palco ? (
              <div className="mb-2 grid grid-cols-2 gap-3">
                <button type="button" disabled={!posicao.anterior} onClick={anterior} className="min-h-16 rounded-2xl bg-surface-2 text-[18px] font-bold disabled:opacity-30">
                  ‹ Anterior
                </button>
                <button type="button" disabled={!posicao.proximo} onClick={proxima} className="min-h-16 rounded-2xl bg-primaria text-[18px] font-bold text-sobre-primaria disabled:opacity-30">
                  Próxima ›
                </button>
              </div>
            ) : (
              <div className="mb-1 flex items-center justify-between gap-2 text-[14px]">
                <button type="button" disabled={!posicao.anterior} onClick={anterior} className="flex min-h-10 items-center gap-1 font-semibold text-texto-2 disabled:opacity-30">
                  <ChevronLeft size={18} aria-hidden /> Anterior
                </button>
                <button type="button" disabled={!posicao.proximo} onClick={proxima} className="flex min-h-10 min-w-0 items-center gap-1 disabled:opacity-30">
                  <span className="text-texto-2">Próxima</span>
                  <span className="truncate font-bold">{proximaPeca ? rotuloPeca(proximaPeca.numero, proximaPeca.titulo) : posicao.proximo ? '…' : 'fim'}</span>
                  <ChevronRight size={18} aria-hidden />
                </button>
              </div>
            ))
          )}

          {mostrarControles && (
            <div className="flex items-center gap-1">
              <div className="w-[148px] shrink-0">
                <SegmentoModo modo={modo} aoMudar={setModo} />
              </div>
              <Controle rotulo="Tom" onClick={() => setSheet('tom')} desativado={!tomOriginal}>
                <span className={`text-[17px] font-extrabold ${temTomPessoal ? 'text-dourado-texto' : ''}`}>{tomAtual || '—'}</span>
              </Controle>
              <Controle rotulo={rolando ? 'Pausar' : 'Rolar'} onClick={() => setRolando(!rolando)} ativo={rolando}>
                {rolando ? <Pause size={20} aria-hidden /> : <Play size={20} aria-hidden />}
              </Controle>
              <Controle rotulo="Fonte" onClick={() => setSheet('fonte')}>
                <span className="text-[15px] font-bold">
                  A<span className="text-[11px]">a</span>
                </span>
              </Controle>
              {palco ? (
                <Controle rotulo="Sair" onClick={() => irSemPalco()}>
                  <X size={20} aria-hidden />
                </Controle>
              ) : (
                <Controle rotulo="Mais" onClick={() => setSheet('mais')}>
                  <span className="text-[18px] leading-none font-bold">···</span>
                </Controle>
              )}
            </div>
          )}
        </div>
      </footer>

      <TomSheet
        aberto={sheet === 'tom'}
        aoFechar={() => setSheet(null)}
        tomOriginal={tomOriginal}
        tomCulto={tomCulto}
        semitons={semitons}
        aoMudar={(n) => setTomPessoal(normalizarSemitons(n) === semitonsCulto ? null : n)}
      />
      <FonteSheet aberto={sheet === 'fonte'} aoFechar={() => setSheet(null)} tamanho={tamanho} aoMudar={setTamanho} />
      <AcordesSheet aberto={sheet === 'acordes'} aoFechar={() => setSheet(null)} acordes={acordes} foco={acordeFoco} />
      <ExibicaoSheet
        aberto={sheet === 'exibicao'}
        aoFechar={() => setSheet(null)}
        tema={tema}
        aoMudarTema={setTema}
        telaLigada={telaLigadaPref}
        aoMudarTelaLigada={setTelaLigadaPref}
        aoModoPalco={() => {
          setSheet(null);
          const q = new URLSearchParams(params);
          q.set('palco', '1');
          navegar(`/ler/${ref}?${q}`, { replace: true });
        }}
      />
      <MaisSheet
        aberto={sheet === 'mais'}
        aoFechar={() => setSheet(null)}
        ehAdm={!!eu && eu.papel !== 'membro'}
        favorito={favorito}
        aoFavoritar={() => {
          alternarFavorito.mutate(ref);
          toast(favorito ? 'Removido dos favoritos' : 'Adicionado aos favoritos');
        }}
        aoCompartilhar={compartilhar}
        aoAcordes={() => {
          setAcordeFoco(null);
          setSheet('acordes');
        }}
        partituraUrl={peca.partituraUrl}
        youtube={peca.youtube}
        aoVivoDisponivel={podeConduzir && !souLider}
        aoIniciarAoVivo={() => {
          setSheet(null);
          void conduzirPara(ref, posicao?.evento.id ?? null);
        }}
      />
    </div>
  );

  function irSemPalco() {
    const q = new URLSearchParams(params);
    q.delete('palco');
    navegar(`/ler/${ref}${q.size ? `?${q}` : ''}`, { replace: true });
  }
}

function rotuloPeca(numero: number | null, titulo: string) {
  return numero ? `${numero} · ${titulo}` : titulo;
}

function SegmentoModo({ modo, aoMudar }: { modo: Modo; aoMudar: (m: Modo) => void }) {
  return (
    <div role="tablist" aria-label="Cifra ou letra" className="flex rounded-xl bg-surface-2 p-1">
      {(['cifra', 'letra'] as const).map((m) => (
        <button
          key={m}
          role="tab"
          type="button"
          aria-selected={modo === m}
          onClick={() => aoMudar(m)}
          className={`min-h-11 flex-1 rounded-lg text-[15px] font-bold ${modo === m ? 'bg-surface text-texto shadow-sm' : 'text-texto-2'}`}
        >
          {m === 'cifra' ? 'Cifra' : 'Letra'}
        </button>
      ))}
    </div>
  );
}

function Controle({
  rotulo,
  onClick,
  children,
  ativo,
  desativado,
}: {
  rotulo: string;
  onClick: () => void;
  children: ReactNode;
  ativo?: boolean;
  desativado?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={desativado}
      aria-pressed={ativo}
      className={`flex min-h-13 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl disabled:opacity-40 ${ativo ? 'bg-primaria-suave text-primaria' : 'text-texto'}`}
    >
      <span className="flex h-6 items-center">{children}</span>
      <span className="text-[12px] font-semibold text-texto-2">{rotulo}</span>
    </button>
  );
}
