import { CirclePlay, FileMusic, Guitar, MessageCircle, Minus, MonitorPlay, Plus, Star } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { TONS, distanciaEntreTons, normalizarSemitons, transporTom } from '../../core/cifra/acorde';
import { FONTE_MAX, FONTE_MIN, type Tema } from '../../app/preferencias';
import { Botao, BotaoIcone } from '../../ui/Botao';
import { Interruptor } from '../../ui/Interruptor';
import { LinhaMenu } from '../../ui/LinhaMenu';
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
        <BotaoIcone rotulo="Meio tom abaixo" tonal className="size-14" onClick={() => aoMudar(normalizarSemitons(semitons - 1))}>
          <Minus aria-hidden />
        </BotaoIcone>
        <div className="text-center">
          <p className="text-display text-acorde" aria-live="polite">
            {atual}
          </p>
          <p className="text-legenda text-texto-2">
            {semitons === semitonsRef ? `Tom do ${rotuloRef}` : `Seu tom · ${rotuloRef} ${referencia}`}
          </p>
        </div>
        <BotaoIcone rotulo="Meio tom acima" tonal className="size-14" onClick={() => aoMudar(normalizarSemitons(semitons + 1))}>
          <Plus aria-hidden />
        </BotaoIcone>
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
              className={`flex min-h-14 flex-col items-center justify-center rounded-xl border-2 text-[17px] leading-5 font-bold ${
                escolhido ? 'border-acorde bg-acorde text-bg' : ehRef ? 'border-borda-forte bg-surface-2 text-texto' : 'border-transparent bg-surface-2 text-texto'
              }`}
            >
              {nome}
              {ehRef && <span className={`text-[12px] leading-3.5 font-semibold ${escolhido ? '' : 'text-texto-2'}`}>{rotuloRef}</span>}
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
      <div className="flex items-center gap-4">
        <BotaoIcone rotulo="Diminuir" tonal onClick={() => aoMudar(Math.max(FONTE_MIN, tamanho - 2))}>
          <Minus size={20} aria-hidden />
        </BotaoIcone>
        <input
          type="range"
          min={FONTE_MIN}
          max={FONTE_MAX}
          step={1}
          value={tamanho}
          onChange={(e) => aoMudar(Number(e.target.value))}
          className="h-12 min-w-0 flex-1 accent-primaria"
          aria-label="Tamanho da letra"
        />
        <BotaoIcone rotulo="Aumentar" tonal onClick={() => aoMudar(Math.min(FONTE_MAX, tamanho + 2))}>
          <Plus size={20} aria-hidden />
        </BotaoIcone>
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
            <figcaption className="text-subtitulo font-extrabold text-acorde">{a}</figcaption>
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

// ------------------------------------------------------------------ Mais
/** Mostra só o que esta música tem e o que já funciona. */
export function MaisSheet({
  aberto,
  aoFechar,
  favorito,
  aoFavoritar,
  aoCompartilhar,
  aoAcordes,
  partituraUrl,
  youtube,
}: {
  aberto: boolean;
  aoFechar: () => void;
  favorito: boolean;
  aoFavoritar: () => void;
  aoCompartilhar: () => void;
  aoAcordes: () => void;
  partituraUrl: string | null;
  youtube: string | null;
}) {
  const abrir = (url: string) => window.open(url, '_blank', 'noopener');
  return (
    <Sheet aberto={aberto} aoFechar={aoFechar} titulo="Mais">
      <ul>
        <LinhaMenu Icone={Guitar} rotulo="Acordes desta música" onClick={aoAcordes} />
        {partituraUrl && <LinhaMenu Icone={FileMusic} rotulo="Partitura" onClick={() => abrir(partituraUrl)} />}
        {youtube && <LinhaMenu Icone={CirclePlay} rotulo="YouTube" onClick={() => abrir(youtube)} />}
        <LinhaMenu Icone={Star} rotulo={favorito ? 'Tirar dos favoritos' : 'Favoritar'} onClick={aoFavoritar} />
        <LinhaMenu Icone={MessageCircle} rotulo="Enviar pelo WhatsApp" descricao="Manda a cifra ou a letra que você está vendo" onClick={aoCompartilhar} />
      </ul>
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
            valor={tema}
          aoMudar={aoMudarTema}
          opcoes={[
            { valor: 'claro', rotulo: 'Claro' },
            { valor: 'escuro', rotulo: 'Escuro' },
            { valor: 'auto', rotulo: 'Automático' },
          ]}
        />
      </Linha>
      <ul className="mt-2">
        <LinhaMenu
          rotulo="Tela sempre ligada"
          lado={<Interruptor ligado={telaLigada} aoMudar={aoMudarTelaLigada} rotulo="Tela sempre ligada" />}
        />
      </ul>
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
