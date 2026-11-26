// Cifra: do formato "[Acorde]sílaba" para uma estrutura que a tela desenha sem
// rolagem lateral. Cada palavra é um bloco com seus acordes; a linha quebra entre palavras.

import { normalizarSemitons, transporAcorde, transporTom } from './acorde';

export type TipoParte = 'estrofe' | 'coro';

/** Uma parte como vem da fonte (hinário ou música). */
export interface ParteFonte {
  tipo: TipoParte;
  linhas: string[];
}

/** Pedaço de palavra: o acorde (se houver) começa junto com este texto. */
export interface Segmento {
  acorde: string | null;
  texto: string;
}

export type Palavra = Segmento[];
export type Linha = Palavra[];

export interface Parte {
  tipo: TipoParte;
  /** Número da estrofe (1, 2, 3…). Coros não são numerados. */
  numero: number | null;
  rotulo: string;
  linhas: Linha[];
}

export interface Cifra {
  partes: Parte[];
}

const RE_ACORDE = /\[([^\]]*)\]/g;

/** Quebra uma linha da fonte em segmentos lineares (acorde + texto até o próximo acorde). */
function segmentosDaLinha(linha: string): Segmento[] {
  const out: Segmento[] = [];
  let ultimo = 0;
  let acordeAtual: string | null = null;
  for (const m of linha.matchAll(RE_ACORDE)) {
    const texto = linha.slice(ultimo, m.index);
    if (texto || acordeAtual !== null) out.push({ acorde: acordeAtual, texto });
    acordeAtual = m[1]!.trim() || null;
    ultimo = m.index! + m[0].length;
  }
  const resto = linha.slice(ultimo);
  if (resto || acordeAtual !== null) out.push({ acorde: acordeAtual, texto: resto });
  return out;
}

/** Agrupa segmentos em palavras: espaços separam palavras; um acorde no meio da palavra vira outro segmento. */
function palavrasDosSegmentos(segmentos: Segmento[]): Linha {
  const palavras: Linha = [];
  let atual: Palavra = [];
  const fechar = () => {
    if (atual.length) palavras.push(atual);
    atual = [];
  };
  for (const seg of segmentos) {
    const pedacos = seg.texto.split(/(\s+)/);
    let acorde = seg.acorde;
    let primeiro = true;
    for (const p of pedacos) {
      if (/^\s+$/.test(p)) {
        // Acorde parado antes de um espaço (ex.: "[A7] viver") vira um bloco só de acorde.
        if (primeiro && acorde !== null) {
          atual.push({ acorde, texto: '' });
          acorde = null;
        }
        fechar();
        primeiro = false;
        continue;
      }
      if (p === '') {
        if (primeiro && acorde !== null && pedacos.length === 1) {
          atual.push({ acorde, texto: '' });
          acorde = null;
        }
        continue;
      }
      atual.push({ acorde: primeiro ? acorde : null, texto: p });
      if (primeiro) acorde = null;
      primeiro = false;
    }
  }
  fechar();
  return juntarSilabasSeparadas(palavras.map(removerHifenDeQuebra));
}

/** "fortale-[F#m]za": o hífen da fonte só marcava a quebra; a tela desenha o seu próprio. */
function removerHifenDeQuebra(p: Palavra): Palavra {
  return p.map((s, i) => {
    const proximo = p[i + 1];
    if (proximo && proximo.acorde !== null && /\p{L}-$/u.test(s.texto)) return { ...s, texto: s.texto.slice(0, -1) };
    return s;
  });
}

/** "Chu [E]- vas": a sílaba solta com hífen é colada na palavra anterior e na seguinte. */
function juntarSilabasSeparadas(palavras: Linha): Linha {
  const out: Linha = [];
  for (let i = 0; i < palavras.length; i++) {
    const p = palavras[i]!;
    const texto = p.map((s) => s.texto).join('');
    const anterior = out[out.length - 1];
    const seguinte = palavras[i + 1];
    if ((texto === '-' || texto === '–') && anterior && seguinte) {
      // Nenhum acorde do hífen se perde: o último vai para a sílaba seguinte (se ela não tiver),
      // os demais ficam como blocos só de acorde.
      const acordes = p.flatMap((s) => (s.acorde !== null ? [s.acorde] : []));
      const [primeiro, ...resto] = seguinte;
      const herda = primeiro!.acorde === null ? (acordes.pop() ?? null) : null;
      const juntado: Palavra = [
        ...anterior,
        ...acordes.map((acorde) => ({ acorde, texto: '' })),
        { acorde: primeiro!.acorde ?? herda, texto: primeiro!.texto },
        ...resto,
      ];
      out[out.length - 1] = juntado;
      i++;
      continue;
    }
    out.push(p);
  }
  return out;
}

export function lerLinha(linha: string): Linha {
  return palavrasDosSegmentos(segmentosDaLinha(linha));
}

export function lerCifra(partes: ParteFonte[]): Cifra {
  let estrofe = 0;
  return {
    partes: partes.map((p) => {
      const numero = p.tipo === 'estrofe' ? ++estrofe : null;
      return {
        tipo: p.tipo,
        numero,
        rotulo: p.tipo === 'coro' ? 'Coro' : `Estrofe ${numero}`,
        linhas: p.linhas.map(lerLinha),
      };
    }),
  };
}

/** Transpõe todos os acordes. O tom de destino decide entre sustenido e bemol. */
export function transporCifra(cifra: Cifra, semitons: number, tomOriginal: string): Cifra {
  const n = normalizarSemitons(semitons);
  if (n === 0) return cifra;
  const destino = transporTom(tomOriginal, n);
  return {
    partes: cifra.partes.map((parte) => ({
      ...parte,
      linhas: parte.linhas.map((linha) =>
        linha.map((palavra) =>
          palavra.map((s) => (s.acorde === null ? s : { ...s, acorde: transporAcorde(s.acorde, n, destino) })),
        ),
      ),
    })),
  };
}

export function linhaTemAcorde(linha: Linha): boolean {
  return linha.some((p) => p.some((s) => s.acorde !== null));
}

/** Texto da linha sem acordes ("só letra"). */
export function textoDaLinha(linha: Linha): string {
  return linha
    .map((p) => p.map((s) => s.texto).join(''))
    .filter((t) => t !== '')
    .join(' ');
}

/** Acordes distintos, na ordem em que aparecem (para o sheet de acordes). */
export function acordesDaCifra(cifra: Cifra): string[] {
  const vistos = new Set<string>();
  for (const parte of cifra.partes)
    for (const linha of parte.linhas)
      for (const palavra of linha)
        for (const s of palavra) if (s.acorde && !vistos.has(s.acorde)) vistos.add(s.acorde);
  return [...vistos];
}

/** Linha de acordes alinhada sobre a linha de letra, em texto puro (WhatsApp). */
function linhaEmTexto(linha: Linha): string[] {
  let acordes = '';
  let letra = '';
  linha.forEach((palavra, i) => {
    if (i > 0) letra += ' ';
    for (const s of palavra) {
      if (s.acorde) {
        if (acordes.length > letra.length) letra = letra.padEnd(acordes.length, s.texto ? '-' : ' ');
        acordes = acordes.padEnd(letra.length) + s.acorde + ' ';
      }
      letra += s.texto;
    }
  });
  const out = [letra.trimEnd()];
  if (acordes.trim()) out.unshift(acordes.trimEnd());
  return out;
}

export interface OpcoesTexto {
  titulo: string;
  subtitulo?: string;
  comAcordes: boolean;
}

/** Texto para compartilhar (WhatsApp): cifra em monoespaço ou só a letra. */
export function cifraEmTexto(cifra: Cifra, op: OpcoesTexto): string {
  const blocos = cifra.partes.map((parte) => {
    const linhas = parte.linhas.flatMap((l) => (op.comAcordes ? linhaEmTexto(l) : [textoDaLinha(l)]));
    const corpo = op.comAcordes ? '```\n' + linhas.join('\n') + '\n```' : linhas.join('\n');
    return `*${parte.rotulo}*\n${corpo}`;
  });
  const cabecalho = `*${op.titulo}*` + (op.subtitulo ? `\n_${op.subtitulo}_` : '');
  return [cabecalho, ...blocos].join('\n\n');
}
