import {
  BarChart3,
  FileMusic,
  Guitar,
  Headphones,
  ListPlus,
  Minus,
  Pencil,
  Plus,
  Radio,
  Share2,
  Star,
  CirclePlay,
  MonitorPlay,
} from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { TONS, distanciaEntreTons, normalizarSemitons, transporTom } from '../../core/cifra/acorde';
import { FONTE_MAX, FONTE_MIN, type Tema } from '../../app/preferencias';
import { Botao } from '../../ui/Botao';
import { Segmentado } from '../../ui/Segmentado';
import { Sheet } from '../../ui/Sheet';
import { DiagramaPianoSvg, DiagramaViolaoSvg } from './Diagramas';

// ------------------------------------------------------------------ Tom (1i)
export function TomSheet({
  aberto,
  aoFechar,
  tomOriginal,
  tomCulto,
  semitons,
  aoMudar,
}: {
  aberto: boolean;
  aoFechar: () => void;
  tomOriginal: string;
  tomCulto: string;
  semitons: number;
  aoMudar: (semitons: number) => void;
}) {
  const menor = /m$/.test(tomOriginal) && !/7M$/.test(tomOriginal);
  const atual = transporTom(tomOriginal, semitons);
  const referencia = tomCulto || tomOriginal;
  const rotuloRef = tomCulto ? 'culto' : 'original';
  const semitonsRef = distanciaEntreTons(tomOriginal, referencia);
  return (
    <Sheet
      aberto={aberto}
      aoFechar={aoFechar}
      titulo="Tom"
      descricao={tomCulto ? `A mudança vale só para você. O tom do culto é ${tomCulto}.` : `A mudança vale só para você. O tom original é ${tomOriginal}.`}
    >
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          aria-label="Meio tom abaixo"
          className="flex size-14 items-center justify-center rounded-2xl border border-borda text-primaria"
          onClick={() => aoMudar(normalizarSemitons(semitons - 1))}
        >
          <Minus aria-hidden />
        </button>
        <div className="text-center">
          <p className="text-display text-primaria" aria-live="polite">
            {atual}
          </p>
          <p className="text-legenda text-texto-2">
            {semitons === semitonsRef ? `Tom do ${rotuloRef}` : `Seu tom · ${rotuloRef} ${referencia}`}
          </p>
        </div>
        <button
          type="button"
          aria-label="Meio tom acima"
          className="flex size-14 items-center justify-center rounded-2xl border border-borda text-primaria"
          onClick={() => aoMudar(normalizarSemitons(semitons + 1))}
        >
          <Plus aria-hidden />
        </button>
      </div>
      <div className="mt-5 grid grid-cols-4 gap-2" role="radiogroup" aria-label="Escolher tom">
        {TONS.map((t) => {
          const nome = t + (menor ? 'm' : '');
          const n = distanciaEntreTons(tomOriginal, nome);
          const escolhido = normalizarSemitons(n) === normalizarSemitons(semitons);
          const ehRef = normalizarSemitons(n) === normalizarSemitons(semitonsRef);
          return (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={escolhido}
              onClick={() => aoMudar(n)}
              className={`flex min-h-14 flex-col items-center justify-center rounded-xl border text-[17px] font-extrabold ${
                escolhido ? 'border-primaria bg-primaria text-sobre-primaria' : 'border-borda text-texto'
              }`}
            >
              {nome}
              {ehRef && <span className={`text-[10px] font-bold uppercase ${escolhido ? '' : 'text-dourado-texto'}`}>{rotuloRef}</span>}
            </button>
          );
        })}
      </div>
      <Botao variante="terciario" largo className="mt-3" disabled={semitons === semitonsRef} onClick={() => aoMudar(semitonsRef)}>
        Voltar ao tom do {rotuloRef} ({referencia})
      </Botao>
    </Sheet>
  );
}

// ------------------------------------------------------------------ Fonte
export function FonteSheet({ aberto, aoFechar, tamanho, aoMudar }: { aberto: boolean; aoFechar: () => void; tamanho: number; aoMudar: (n: number) => void }) {
  return (
    <Sheet aberto={aberto} aoFechar={aoFechar} titulo="Tamanho da letra" descricao="Vale para todas as músicas neste aparelho.">
      <div className="flex items-center gap-3">
        <button type="button" aria-label="Diminuir" className="flex size-12 items-center justify-center rounded-xl border border-borda text-[15px] font-bold" onClick={() => aoMudar(Math.max(FONTE_MIN, tamanho - 2))}>
          A−
        </button>
        <input
          type="range"
          min={FONTE_MIN}
          max={FONTE_MAX}
          step={1}
          value={tamanho}
          onChange={(e) => aoMudar(Number(e.target.value))}
          className="flex-1 accent-[var(--primary)]"
          aria-label="Tamanho da letra"
        />
        <button type="button" aria-label="Aumentar" className="flex size-12 items-center justify-center rounded-xl border border-borda text-[20px] font-bold" onClick={() => aoMudar(Math.min(FONTE_MAX, tamanho + 2))}>
          A+
        </button>
      </div>
      <p className="mt-4 rounded-xl bg-surface-2 p-4" style={{ fontSize: tamanho }}>
        Brilha no meio do teu viver
      </p>
      <p className="mt-2 text-center text-legenda text-texto-2">{tamanho} px</p>
    </Sheet>
  );
}

// ------------------------------------------------------------------ Acordes (1j)
export function AcordesSheet({ aberto, aoFechar, acordes, foco }: { aberto: boolean; aoFechar: () => void; acordes: string[]; foco: string | null }) {
  const [instrumento, setInstrumento] = useState<'violao' | 'piano'>('violao');
  const trilho = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!aberto || !foco) return;
    const el = trilho.current?.querySelector<HTMLElement>(`[data-nome="${CSS.escape(foco)}"]`);
    el?.scrollIntoView({ inline: 'center', block: 'nearest' });
  }, [aberto, foco, instrumento]);
  return (
    <Sheet aberto={aberto} aoFechar={aoFechar} titulo="Acordes desta música">
      <Segmentado
        rotulo="Instrumento"
        compacto
        valor={instrumento}
        aoMudar={setInstrumento}
        opcoes={[
          { valor: 'violao', rotulo: 'Violão' },
          { valor: 'piano', rotulo: 'Piano' },
        ]}
      />
      <div ref={trilho} className="-mx-5 mt-4 flex snap-x gap-3 overflow-x-auto px-5 pb-2">
        {acordes.map((a) => (
          <figure
            key={a}
            data-nome={a}
            className={`flex shrink-0 snap-center flex-col items-center gap-1 rounded-2xl border p-3 text-texto ${a === foco ? 'border-primaria' : 'border-borda'}`}
          >
            <figcaption className="text-[16px] font-extrabold text-acorde">{a}</figcaption>
            {instrumento === 'violao' ? <DiagramaViolaoSvg acorde={a} /> : <DiagramaPianoSvg acorde={a} />}
          </figure>
        ))}
      </div>
      <p className="mt-2 text-legenda text-texto-2">
        {acordes.length > 3 ? `Deslize para ver os ${acordes.length} acordes.` : 'Toque num acorde da cifra para vê-lo aqui.'}
      </p>
    </Sheet>
  );
}

// ------------------------------------------------------------------ Mais (1k)
interface Acao {
  rotulo: string;
  Icone: typeof Star;
  fazer?: () => void;
  ativo?: boolean;
  emBreve?: boolean;
}

function Recurso({ a }: { a: Acao }) {
  const desativado = !a.fazer;
  return (
    <button
      type="button"
      disabled={desativado}
      onClick={a.fazer}
      className="flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-2xl bg-surface-2 text-[13px] font-bold text-texto disabled:opacity-40"
    >
      <a.Icone size={22} aria-hidden className="text-primaria" />
      {a.rotulo}
    </button>
  );
}

function LinhaAcao({ a }: { a: Acao }) {
  return (
    <button
      type="button"
      disabled={!a.fazer}
      onClick={a.fazer}
      className="flex min-h-13 w-full items-center gap-3 rounded-xl px-2 text-left text-[16px] font-semibold disabled:opacity-45"
    >
      <a.Icone size={22} aria-hidden className={a.ativo ? 'fill-dourado text-dourado' : 'text-texto-2'} />
      <span className="flex-1">{a.rotulo}</span>
      {a.emBreve && <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-bold text-texto-2">em breve</span>}
    </button>
  );
}

export function MaisSheet({
  aberto,
  aoFechar,
  ehAdm,
  favorito,
  aoFavoritar,
  aoCompartilhar,
  aoAcordes,
  partituraUrl,
  youtube,
  aoIniciarAoVivo,
  aoVivoDisponivel,
}: {
  aberto: boolean;
  aoFechar: () => void;
  ehAdm: boolean;
  favorito: boolean;
  aoFavoritar: () => void;
  aoCompartilhar: () => void;
  aoAcordes: () => void;
  partituraUrl: string | null;
  youtube: string | null;
  aoIniciarAoVivo: (() => void) | null;
  aoVivoDisponivel: boolean;
}) {
  const abrir = (url: string) => () => window.open(url, '_blank', 'noopener');
  const recursos: Acao[] = [
    { rotulo: 'Partitura', Icone: FileMusic, fazer: partituraUrl ? abrir(partituraUrl) : undefined },
    { rotulo: 'Acordes', Icone: Guitar, fazer: aoAcordes },
    { rotulo: 'Áudios', Icone: Headphones },
    { rotulo: 'YouTube', Icone: CirclePlay, fazer: youtube ? abrir(youtube) : undefined },
  ];
  return (
    <Sheet aberto={aberto} aoFechar={aoFechar} titulo="Mais">
      <div className="grid grid-cols-4 gap-2">
        {recursos.map((a) => (
          <Recurso key={a.rotulo} a={a} />
        ))}
      </div>
      <div className="mt-3 flex flex-col">
        <LinhaAcao a={{ rotulo: 'Compartilhar no WhatsApp', Icone: Share2, fazer: aoCompartilhar }} />
        <LinhaAcao a={{ rotulo: favorito ? 'Remover dos favoritos' : 'Favoritar', Icone: Star, fazer: aoFavoritar, ativo: favorito }} />
        <LinhaAcao a={{ rotulo: 'Estatísticas', Icone: BarChart3, emBreve: true }} />
      </div>
      {ehAdm && (
        <>
          <p className="mt-4 mb-1 text-sobretitulo uppercase text-texto-2">Gestão · só ADM</p>
          <div className="flex flex-col">
            <LinhaAcao a={{ rotulo: 'Adicionar ao setlist', Icone: ListPlus, emBreve: true }} />
            <LinhaAcao a={{ rotulo: 'Editar cifra', Icone: Pencil, emBreve: true }} />
            {aoVivoDisponivel && <LinhaAcao a={{ rotulo: 'Iniciar Ao vivo', Icone: Radio, fazer: aoIniciarAoVivo ?? undefined }} />}
          </div>
        </>
      )}
    </Sheet>
  );
}

// ------------------------------------------------------------------ Exibição (⋯ do topo)
export function ExibicaoSheet({
  aberto,
  aoFechar,
  tema,
  aoMudarTema,
  telaLigada,
  aoMudarTelaLigada,
  aoModoPalco,
}: {
  aberto: boolean;
  aoFechar: () => void;
  tema: Tema;
  aoMudarTema: (t: Tema) => void;
  telaLigada: boolean;
  aoMudarTelaLigada: (v: boolean) => void;
  aoModoPalco: () => void;
}) {
  return (
    <Sheet aberto={aberto} aoFechar={aoFechar} titulo="Exibição">
      <Botao largo icone={<MonitorPlay size={20} aria-hidden />} onClick={aoModoPalco}>
        Modo palco
      </Botao>
      <p className="mt-1 mb-4 text-center text-legenda text-texto-2">Fundo escuro, letra grande e tela sempre ligada.</p>
      <Linha rotulo="Tema">
        <Segmentado
          rotulo="Tema"
          compacto
          valor={tema}
          aoMudar={aoMudarTema}
          opcoes={[
            { valor: 'claro', rotulo: 'Claro' },
            { valor: 'escuro', rotulo: 'Escuro' },
            { valor: 'auto', rotulo: 'Automático' },
          ]}
        />
      </Linha>
      <label className="mt-4 flex min-h-12 items-center justify-between gap-3">
        <span className="text-[16px] font-semibold">Tela sempre ligada</span>
        <input type="checkbox" role="switch" checked={telaLigada} onChange={(e) => aoMudarTelaLigada(e.target.checked)} className="size-6 accent-[var(--primary)]" />
      </label>
    </Sheet>
  );
}

function Linha({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-2 text-legenda text-texto-2">{rotulo}</p>
      {children}
    </div>
  );
}
