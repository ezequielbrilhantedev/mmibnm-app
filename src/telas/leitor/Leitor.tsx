import { ALargeSmall, ChevronDown, ChevronLeft, ChevronRight, Ellipsis, EllipsisVertical, Minus, Music, Pause, Play, Plus, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { distanciaEntreTons, normalizarSemitons, transporTom } from '../../core/cifra/acorde';
import { acordesDaCifra, cifraEmTexto, lerCifra, transporCifra } from '../../core/cifra/cifra';
import { posicaoNoSetlist } from '../../core/setlist';
import { aplicarTema, usePreferencia, useTema } from '../../app/preferencias';
import { useAlternarFavorito, useFavoritos, usePeca, usePecas, useSetlists } from '../../data/consultas';
import type { ItemSetlist, Ref } from '../../data/tipos';
import { Botao, BotaoIcone } from '../../ui/Botao';
import { ErroCarregar, Esqueleto, Vazio } from '../../ui/estados';
import { Etiqueta } from '../../ui/Etiqueta';
import { Segmentado } from '../../ui/Segmentado';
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

  const { peca, carregando, erro } = usePeca(ref);
  const setlists = useSetlists();
  const favoritos = useFavoritos();
  const alternarFavorito = useAlternarFavorito();

  // ---------------- contexto do setlist ("5 de 6 · Culto da noite")
  const setlist = setlists.data?.find((s) => s.id === setlistId) ?? null;
  const posicao = useMemo(
    () => (setlist ? posicaoNoSetlist<ItemSetlist>(setlist.eventos, (i) => i.ref === ref, eventoParam ?? undefined) : null),
    [setlist, ref, eventoParam],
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

  useTelaLigada(rolando || palco || telaLigadaPref);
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
      navegar(`/ler/${destino}?${q}`, { replace: true });
    },
    [setlist, palco, navegar],
  );

  const anterior = () => posicao?.anterior && irPara(posicao.anterior.item.ref, posicao.anterior.evento.id);
  const proxima = () => posicao?.proximo && irPara(posicao.proximo.item.ref, posicao.proximo.evento.id);

  // Deslizar para o lado = Anterior / Próxima.
  const toque = useRef<{ x: number; y: number } | null>(null);
  const aoSoltar = (x: number, y: number) => {
    const ini = toque.current;
    toque.current = null;
    if (!ini) return;
    const dx = x - ini.x;
    if (Math.abs(dx) < 80 || Math.abs(y - ini.y) > Math.abs(dx) * 0.6) return;
    if (dx < 0) proxima();
    else anterior();
  };

  const voltar = () => (window.history.length > 1 ? navegar(-1) : navegar('/'));
  const favorito = (favoritos.data ?? []).includes(ref);

  const compartilhar = async () => {
    if (!cifra || !peca) return;
    const texto = cifraEmTexto(cifra, {
      titulo: peca.titulo,
      subtitulo: [peca.subtitulo, tomAtual && `Tom ${tomAtual}`].filter(Boolean).join(' · '),
      comAcordes: modo === 'cifra',
    });
    window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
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
        <BotaoIcone rotulo="Voltar" className="-ml-3" onClick={voltar}>
          <ChevronLeft aria-hidden />
        </BotaoIcone>
        {erro ? (
          <ErroCarregar oQue="a música" />
        ) : (
          <Vazio
            Icone={Music}
            titulo="Esta música não está mais aqui"
            texto="Ela pode ter saído do Repertório ou mudado de endereço."
            acao={
              <Botao variante="secundario" onClick={() => navegar('/repertorio')}>
                Ver o repertório
              </Botao>
            }
          />
        )}
      </div>
    );

  const tamanhoTexto = palco ? Math.max(tamanho + 6, 26) : tamanho;
  const mostrarControles = !palco || controlesPalco;

  return (
    <div className="min-h-dvh bg-bg">
      {/* Topo: voltar, título, número e "⋯" (exibição). Recolhe ao rolar. */}
      <header
        className={`sticky top-0 z-30 border-b border-transparent bg-bg/95 backdrop-blur transition-transform duration-200 pt-seguro ${
          recolhido && !palco ? '-translate-y-full' : ''
        }`}
      >
        <div className="mx-auto flex min-h-15 max-w-[640px] items-center gap-1 px-2 pt-2">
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
            <div className="flex items-center gap-3 text-legenda">
              <span className="font-extrabold">
                {posicao.posicao} de {posicao.total}
              </span>
              <span className="truncate text-texto-2">{posicao.evento.nome}</span>
              <span className="h-1 flex-1 overflow-hidden rounded-full bg-borda" aria-hidden>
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
          <p className="mb-3">
            <Etiqueta tipo="neutra">
              Seu tom {tomAtual} · {tomCulto ? `culto ${tomCulto}` : `original ${tomOriginal}`}
            </Etiqueta>
          </p>
        )}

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
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-corpo text-texto-2">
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
            <div className="mb-2 flex items-center justify-center gap-2">
              <BotaoIcone rotulo="Mais devagar" tonal onClick={() => setVelocidade(Math.max(8, velocidade - 6))}>
                <Minus size={20} aria-hidden />
              </BotaoIcone>
              <span className="w-28 text-center text-legenda">Velocidade {Math.round(velocidade / 6)}</span>
              <BotaoIcone rotulo="Mais rápido" tonal onClick={() => setVelocidade(Math.min(120, velocidade + 6))}>
                <Plus size={20} aria-hidden />
              </BotaoIcone>
            </div>
          )}

          {posicao &&
            (palco ? (
              <div className="mb-2 grid grid-cols-2 gap-3">
                <Botao variante="secundario" className="min-h-16 rounded-2xl text-[17px]" disabled={!posicao.anterior} icone={<ChevronLeft size={22} aria-hidden />} onClick={anterior}>
                  Anterior
                </Botao>
                <Botao className="min-h-16 rounded-2xl text-[17px]" disabled={!posicao.proximo} onClick={proxima}>
                  Próxima <ChevronRight size={22} aria-hidden />
                </Botao>
              </div>
            ) : (
              <div className="mb-1 flex items-center justify-between gap-2 text-legenda">
                <button type="button" disabled={!posicao.anterior} onClick={anterior} className="flex min-h-11 items-center gap-1 font-semibold text-texto-2 disabled:text-borda-forte">
                  <ChevronLeft size={18} aria-hidden /> Anterior
                </button>
                <button type="button" disabled={!posicao.proximo} onClick={proxima} className="flex min-h-11 min-w-0 items-center gap-1 disabled:text-borda-forte">
                  <span className={posicao.proximo ? 'text-texto-2' : ''}>Próxima</span>
                  <span className="truncate font-bold">{proximaPeca ? rotuloPeca(proximaPeca.numero, proximaPeca.titulo) : posicao.proximo ? '…' : 'fim'}</span>
                  <ChevronRight size={18} className="shrink-0" aria-hidden />
                </button>
              </div>
            ))}

          {mostrarControles && (
            <div className="flex items-center gap-1">
              <div className="w-34 shrink-0">
                <Segmentado<Modo>
                  rotulo="Cifra ou letra"
                  valor={modo}
                  aoMudar={setModo}
                  opcoes={[
                    { valor: 'cifra', rotulo: 'Cifra' },
                    { valor: 'letra', rotulo: 'Letra' },
                  ]}
                />
              </div>
              <Controle rotulo="Tom" onClick={() => setSheet('tom')} desativado={!tomOriginal}>
                <span className="text-[18px] font-extrabold text-acorde">{tomAtual || '—'}</span>
              </Controle>
              <Controle rotulo={rolando ? 'Pausar' : 'Rolar'} onClick={() => setRolando(!rolando)} ativo={rolando}>
                {rolando ? <Pause size={24} aria-hidden /> : <Play size={24} aria-hidden />}
              </Controle>
              <Controle rotulo="Fonte" onClick={() => setSheet('fonte')}>
                <ALargeSmall size={24} aria-hidden />
              </Controle>
              {palco ? (
                <Controle rotulo="Sair" onClick={() => irSemPalco()}>
                  <X size={24} aria-hidden />
                </Controle>
              ) : (
                <Controle rotulo="Mais" onClick={() => setSheet('mais')}>
                  <Ellipsis size={24} aria-hidden />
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
        favorito={favorito}
        aoFavoritar={() => {
          setSheet(null);
          alternarFavorito.mutate(ref);
          toast(favorito ? 'Saiu dos favoritos' : 'Guardado nos favoritos', { rotulo: 'Desfazer', fazer: () => alternarFavorito.mutate(ref) });
        }}
        aoCompartilhar={compartilhar}
        aoAcordes={() => {
          setAcordeFoco(null);
          setSheet('acordes');
        }}
        partituraUrl={peca.partituraUrl}
        youtube={peca.youtube}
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
