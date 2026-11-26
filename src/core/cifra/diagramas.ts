// Diagramas de acordes: notas para o piano e formas para o violão.

import { lerAcorde, nomeDaNota } from './acorde';

/** Intervalos (em semitons a partir da fundamental) de um acorde, lidos da qualidade. */
export function intervalosDoAcorde(qualidade: string): number[] {
  // Notação brasileira: "7+" e "7M" = sétima maior; "5-" e "(5b)" = quinta diminuta; "5+" = aumentada.
  const q = qualidade.replace(/[()]/g, '').replace(/º/g, '°').replace(/maj7?/i, '7M').replace(/7\+/, '7M');
  const menor = /^m(?!aj)/.test(q);
  const diminuto = /°|dim/.test(q);
  const quintaDiminuta = diminuto || /5-|b5|5b|ø/.test(q);
  const aumentado = /5\+|aug/.test(q) || q === '+';
  const sus4 = /(^|[^1])4/.test(q);
  const terca = sus4 ? 5 : menor || diminuto ? 3 : 4;
  const quinta = quintaDiminuta ? 6 : aumentado ? 8 : 7;
  const notas = new Set<number>([0, terca, quinta]);
  if (diminuto && !/7/.test(q)) notas.add(9); // diminuto de hinário = diminuto com sétima (°7)
  if (/7M/.test(q)) notas.add(11);
  else if (/7/.test(q)) notas.add(10);
  if (/6/.test(q) || /13/.test(q)) notas.add(9);
  if (/9-|b9/.test(q)) notas.add(1);
  else if (/9/.test(q)) notas.add(2);
  if (/11/.test(q)) notas.add(5);
  return [...notas].sort((a, b) => a - b);
}

export interface DiagramaPiano {
  nome: string;
  /** Semitons absolutos (0 = C) das teclas marcadas, já com o baixo. */
  teclas: number[];
  notas: string[];
}

export function diagramaPiano(acorde: string, usarBemol = false): DiagramaPiano | null {
  const a = lerAcorde(acorde);
  if (!a) return null;
  const teclas = intervalosDoAcorde(a.qualidade).map((i) => (a.raiz + i) % 12);
  const notas = teclas.map((t) => nomeDaNota(t, usarBemol));
  if (a.baixo !== null && !teclas.includes(a.baixo)) {
    teclas.unshift(a.baixo);
    notas.unshift(nomeDaNota(a.baixo, usarBemol));
  }
  return { nome: acorde, teclas, notas };
}

/** Casas por corda, da 6ª (Mi grave) para a 1ª: -1 = não toca, 0 = solta. */
export type Forma = [number, number, number, number, number, number];

export interface DiagramaViolao {
  nome: string;
  casas: Forma;
  /** Casa da pestana (para o desenho começar nela), ou null em formas abertas. */
  pestana: number | null;
}

// Formas abertas mais usadas, pelo nome normalizado.
const ABERTOS: Record<string, Forma> = {
  C: [-1, 3, 2, 0, 1, 0], C7: [-1, 3, 2, 3, 1, 0], 'C7M': [-1, 3, 2, 0, 0, 0],
  D: [-1, -1, 0, 2, 3, 2], Dm: [-1, -1, 0, 2, 3, 1], D7: [-1, -1, 0, 2, 1, 2], D4: [-1, -1, 0, 2, 3, 3],
  'D/F#': [2, -1, 0, 2, 3, 2], 'D/A': [-1, 0, 0, 2, 3, 2], Dm7: [-1, -1, 0, 2, 1, 1],
  E: [0, 2, 2, 1, 0, 0], Em: [0, 2, 2, 0, 0, 0], E7: [0, 2, 0, 1, 0, 0], Em7: [0, 2, 0, 0, 0, 0], E4: [0, 2, 2, 2, 0, 0],
  G: [3, 2, 0, 0, 0, 3], G7: [3, 2, 0, 0, 0, 1], 'G/B': [-1, 2, 0, 0, 0, 3], 'G/D': [-1, -1, 0, 0, 0, 3],
  A: [-1, 0, 2, 2, 2, 0], Am: [-1, 0, 2, 2, 1, 0], A7: [-1, 0, 2, 0, 2, 0], Am7: [-1, 0, 2, 0, 1, 0],
  A4: [-1, 0, 2, 2, 3, 0], 'A7/4': [-1, 0, 2, 0, 3, 0], 'A/C#': [-1, 4, 2, 2, 2, 0], 'A7/E': [0, 0, 2, 0, 2, 0],
  'A/E': [0, 0, 2, 2, 2, 0], 'C/E': [0, 3, 2, 0, 1, 0], 'C/G': [3, 3, 2, 0, 1, 0], 'Am/G': [3, 0, 2, 2, 1, 0],
  B7: [-1, 2, 1, 2, 0, 2], F: [1, 3, 3, 2, 1, 1],
};

// Formas móveis: [corda da fundamental, desenho relativo à casa da fundamental]
const FORMAS_E: Record<string, number[]> = {
  '': [0, 2, 2, 1, 0, 0], m: [0, 2, 2, 0, 0, 0], '7': [0, 2, 0, 1, 0, 0], m7: [0, 2, 0, 0, 0, 0],
  '7M': [0, 2, 1, 1, 0, 0], '4': [0, 2, 2, 2, 0, 0], '6': [0, 2, 2, 1, 2, 0], m6: [0, 2, 2, 0, 2, 0],
};
const FORMAS_A: Record<string, number[]> = {
  '': [-1, 0, 2, 2, 2, 0], m: [-1, 0, 2, 2, 1, 0], '7': [-1, 0, 2, 0, 2, 0], m7: [-1, 0, 2, 0, 1, 0],
  '7M': [-1, 0, 2, 1, 2, 0], '4': [-1, 0, 2, 2, 3, 0], '°': [-1, 0, 1, 2, 1, -1], 'm7(b5)': [-1, 0, 1, 0, 1, -1],
  '6': [-1, 0, 2, 2, 2, 2], '9': [-1, 0, -1, 0, 0, 0],
};

// Formas com a fundamental na 4ª corda (Ré), boas para diminutos e meio-diminutos.
const FORMAS_D: Record<string, number[]> = {
  '°': [-1, -1, 0, 1, 0, 1],
  'm7(b5)': [-1, -1, 0, 1, 1, 1],
};

function qualidadeSimples(q: string): string {
  const s = q.replace(/º/g, '°').replace(/maj7/i, '7M').replace(/7\+/, '7M');
  if (/^m7\(?b5\)?$|^m5-\/7$|^ø$/.test(s)) return 'm7(b5)';
  if (/^(°|dim)7?$/.test(s)) return '°';
  if (/^(sus)?4$|^7?\/?4$/.test(s)) return s.includes('7') ? '7' : '4';
  return s;
}

export function diagramaViolao(acorde: string): DiagramaViolao | null {
  const a = lerAcorde(acorde);
  if (!a) return null;
  const limpo = acorde.replace(/º/g, '°').replace(/[()]/g, '');
  const aberto = ABERTOS[limpo];
  if (aberto) return { nome: acorde, casas: aberto, pestana: null };
  // Baixo invertido sem forma própria: mostra o acorde base (o baixo está no nome).
  if (a.baixo !== null) {
    const base = diagramaViolao(limpo.replace(/\/[A-G][#b]?$/, ''));
    return base && { ...base, nome: acorde };
  }
  const q = qualidadeSimples(a.qualidade);
  // Fundamental na 6ª (Mi = 4), 5ª (Lá = 9) ou 4ª corda (Ré = 2); escolhe a casa mais baixa.
  const casaE = (a.raiz - 4 + 12) % 12;
  const casaA = (a.raiz - 9 + 12) % 12;
  const casaD = (a.raiz - 2 + 12) % 12;
  const opcoes: { casa: number; forma: number[] }[] = [];
  if (FORMAS_E[q]) opcoes.push({ casa: casaE === 0 ? 12 : casaE, forma: FORMAS_E[q]! });
  if (FORMAS_A[q]) opcoes.push({ casa: casaA === 0 ? 12 : casaA, forma: FORMAS_A[q]! });
  if (FORMAS_D[q]) opcoes.push({ casa: casaD, forma: FORMAS_D[q]! });
  if (!opcoes.length) return null;
  const melhor = opcoes.sort((x, y) => x.casa - y.casa)[0]!;
  const casas = melhor.forma.map((f) => (f < 0 ? -1 : f + melhor.casa)) as Forma;
  return { nome: acorde, casas, pestana: melhor.casa > 0 && FORMAS_D[q] !== melhor.forma ? melhor.casa : null };
}
