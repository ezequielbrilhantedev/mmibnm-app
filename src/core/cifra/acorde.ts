// Acordes: leitura, transposição e escolha de sustenidos/bemóis pelo tom.

const SUSTENIDOS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;
const BEMOIS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'] as const;
const BASE: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Tons maiores escritos com bemol. Os demais usam sustenido. */
const TONS_BEMOL = new Set([5, 10, 3, 8]); // F, Bb, Eb, Ab

/** Nomes dos 12 tons como aparecem para o músico (seletor de tom). */
export const TONS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'] as const;

export interface Acorde {
  /** Semitom da fundamental (0 = C). */
  raiz: number;
  /** Tudo entre a fundamental e o baixo: "m", "7", "m7(b5)", "7/9", "°"… */
  qualidade: string;
  /** Semitom do baixo invertido, se houver (D/F#). */
  baixo: number | null;
  /** O acorde veio entre parênteses na fonte, ex.: "(F7)". */
  entreParenteses: boolean;
}

export function semitomDaNota(nota: string): number | null {
  const m = /^([A-G])([#b]?)$/.exec(nota);
  if (!m) return null;
  const base = BASE[m[1]!]!;
  const acidente = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
  return (base + acidente + 12) % 12;
}

export function lerAcorde(texto: string): Acorde | null {
  let t = texto.trim().replace(/º/g, '°');
  let entreParenteses = false;
  if (t.startsWith('(') && t.endsWith(')')) {
    entreParenteses = true;
    t = t.slice(1, -1);
  }
  const m = /^([A-G][#b]?)(.*)$/.exec(t);
  if (!m) return null;
  const raiz = semitomDaNota(m[1]!);
  if (raiz === null) return null;
  let resto = m[2]!;
  let baixo: number | null = null;
  // "/" também separa extensões (A7/9, B7/4): só é baixo se o último trecho for uma nota.
  const barra = resto.lastIndexOf('/');
  if (barra >= 0) {
    const talvezBaixo = semitomDaNota(resto.slice(barra + 1));
    if (talvezBaixo !== null) {
      baixo = talvezBaixo;
      resto = resto.slice(0, barra);
    }
  }
  return { raiz, qualidade: resto, baixo, entreParenteses };
}

/** Normaliza semitons para o intervalo −6..+6 (nunca "+14"). */
export function normalizarSemitons(n: number): number {
  const r = ((Math.round(n) % 12) + 12) % 12;
  return r > 6 ? r - 12 : r;
}

export function nomeDaNota(semitom: number, usarBemol: boolean): string {
  const i = ((semitom % 12) + 12) % 12;
  return (usarBemol ? BEMOIS : SUSTENIDOS)[i]!;
}

/** Semitom do tom maior de referência (para tom menor, usa o relativo maior). */
function referenciaMaior(tom: string): number | null {
  const a = lerAcorde(tom);
  if (!a) return null;
  const menor = /^m(?!aj)/.test(a.qualidade);
  return menor ? (a.raiz + 3) % 12 : a.raiz;
}

export function tomUsaBemol(tom: string): boolean {
  const ref = referenciaMaior(tom);
  return ref !== null && TONS_BEMOL.has(ref);
}

function escrever(a: Acorde, usarBemol: boolean): string {
  const corpo =
    nomeDaNota(a.raiz, usarBemol) + a.qualidade + (a.baixo !== null ? '/' + nomeDaNota(a.baixo, usarBemol) : '');
  return a.entreParenteses ? `(${corpo})` : corpo;
}

/** Transpõe um tom (ex.: "D" +2 → "E"). Tom vazio continua vazio. */
export function transporTom(tom: string, semitons: number): string {
  const a = lerAcorde(tom);
  if (!a) return tom;
  const n = normalizarSemitons(semitons);
  const novo = { ...a, raiz: (a.raiz + n + 12) % 12 };
  // O próprio tom decide a grafia: Bb e não A#, F# e não Gb.
  const menor = /^m(?!aj)/.test(a.qualidade);
  const referencia = menor ? (novo.raiz + 3) % 12 : novo.raiz;
  return escrever(novo, TONS_BEMOL.has(referencia));
}

/**
 * Transpõe um acorde. A grafia (# ou b) segue o tom de destino da música.
 * Acordes que não forem reconhecidos voltam iguais.
 */
export function transporAcorde(acorde: string, semitons: number, tomDestino: string): string {
  const a = lerAcorde(acorde);
  if (!a) return acorde;
  const n = normalizarSemitons(semitons);
  if (n === 0) return acorde.trim().replace(/º/g, '°');
  const usarBemol = tomUsaBemol(tomDestino);
  return escrever(
    { ...a, raiz: (a.raiz + n + 12) % 12, baixo: a.baixo === null ? null : (a.baixo + n + 12) % 12 },
    usarBemol,
  );
}

/** Diferença em semitons entre dois tons (−6..+6), ex.: de "D" para "E" = +2. */
export function distanciaEntreTons(de: string, para: string): number {
  const a = lerAcorde(de);
  const b = lerAcorde(para);
  if (!a || !b) return 0;
  return normalizarSemitons(b.raiz - a.raiz);
}
