import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  distanciaEntreTons,
  lerAcorde,
  normalizarSemitons,
  transporAcorde,
  transporTom,
} from './acorde';
import {
  acordesDaCifra,
  cifraEmTexto,
  lerCifra,
  lerLinha,
  textoDaLinha,
  transporCifra,
  type ParteFonte,
} from './cifra';
import { diagramaPiano, diagramaViolao, intervalosDoAcorde } from './diagramas';

type Hinario = { hinos: { numero: number; titulo: string; tom: string; partes: ParteFonte[] }[] };
const carregar = (id: string): Hinario =>
  JSON.parse(readFileSync(path.resolve(process.cwd(), `public/data/hinarios/${id}.json`), 'utf8'));

const blocos = (linha: string) =>
  lerLinha(linha).map((p) => p.map((s) => (s.acorde ? `[${s.acorde}]` : '') + s.texto).join('|'));

describe('leitura da linha', () => {
  it('cada palavra é um bloco com seus acordes, e a sílaba dividida fica na mesma palavra', () => {
    expect(blocos('[D]Não somente pra fazer um [D/F#]feito sin[F#°]gular,')).toEqual([
      '[D]Não', 'somente', 'pra', 'fazer', 'um', '[D/F#]feito', 'sin|[F#°]gular,',
    ]);
  });

  it('acorde no fim da linha e acordes seguidos não se perdem', () => {
    expect(blocos('Deves [D/A]fazê-las com fer[A4]vor[A].[D]')).toEqual([
      'Deves', '[D/A]fazê-las', 'com', 'fer|[A4]vor|[A].|[D]',
    ]);
    expect(blocos('[A][A7]mandar;')).toEqual(['[A]|[A7]mandar;']);
  });

  it('acorde antes de espaço vira um bloco só de acorde', () => {
    expect(blocos('do teu [A7/E]viver, [A7] Brilha')).toEqual(['do', 'teu', '[A7/E]viver,', '[A7]', 'Brilha']);
  });

  it('remove o hífen de quebra da fonte e junta sílabas soltas ("Chu - vas")', () => {
    expect(blocos('[D]Ele nos dá [A]fortale-[F#m]za')).toEqual(['[D]Ele', 'nos', 'dá', '[A]fortale|[F#m]za']);
    expect(blocos('[A]Chu [E]- vas de graça')).toEqual(['[A]Chu|[E]vas', 'de', 'graça']);
  });

  it('modo letra não reserva espaço de acorde nem deixa buraco na palavra', () => {
    expect(textoDaLinha(lerLinha('É [A7]mister agir com muito ar[D]dor,'))).toBe('É mister agir com muito ardor,');
  });
});

describe('estrofes e coro', () => {
  it('numera só as estrofes e rotula o coro', () => {
    const c = lerCifra([
      { tipo: 'estrofe', linhas: ['a'] },
      { tipo: 'coro', linhas: ['b'] },
      { tipo: 'estrofe', linhas: ['c'] },
    ]);
    expect(c.partes.map((p) => p.rotulo)).toEqual(['Estrofe 1', 'Coro', 'Estrofe 2']);
  });
});

describe('transposição', () => {
  it('fica sempre entre −6 e +6 (nunca acumula "+14")', () => {
    expect(normalizarSemitons(14)).toBe(2);
    expect(normalizarSemitons(-7)).toBe(5);
    expect(normalizarSemitons(7)).toBe(-5);
    expect(normalizarSemitons(6)).toBe(6);
  });

  it('usa sustenido ou bemol conforme o tom de destino', () => {
    expect(transporTom('D', 2)).toBe('E');
    expect(transporTom('D', -1)).toBe('C#');
    expect(transporTom('C', 3)).toBe('Eb');
    expect(transporTom('G', 3)).toBe('Bb');
    expect(transporTom('Dm', 2)).toBe('Em');
    expect(transporAcorde('D/F#', 2, 'E')).toBe('E/G#');
    expect(transporAcorde('F#°', 2, 'E')).toBe('G#°');
    expect(transporAcorde('A7', 1, 'Eb')).toBe('Bb7');
  });

  it('transpõe baixo invertido e mantém as extensões (7M, 7/9, m7(b5), G(5b))', () => {
    expect(transporAcorde('C7M', 2, 'D')).toBe('D7M');
    expect(transporAcorde('A7/9', 2, 'E')).toBe('B7/9');
    expect(transporAcorde('Bm7(b5)', 2, 'E')).toBe('C#m7(b5)');
    expect(transporAcorde('G(5b)', 2, 'E')).toBe('A(5b)');
    expect(transporAcorde('D6/9/F#', 2, 'E')).toBe('E6/9/G#');
    expect(transporAcorde('(F7)', 2, 'G')).toBe('(G7)');
    expect(lerAcorde('A7/9')).toMatchObject({ qualidade: '7/9', baixo: null });
  });

  it('ida e volta devolve os mesmos acordes', () => {
    const c = lerCifra([{ tipo: 'estrofe', linhas: ['[D]Brilha no [D/F#]meio do teu [A7/E]viver, [A7]'] }]);
    const ida = transporCifra(c, 2, 'D');
    expect(acordesDaCifra(ida)).toEqual(['E', 'E/G#', 'B7/F#', 'B7']);
    expect(acordesDaCifra(transporCifra(ida, -2, 'E'))).toEqual(['D', 'D/F#', 'A7/E', 'A7']);
  });

  it('calcula a distância entre tons', () => {
    expect(distanciaEntreTons('D', 'E')).toBe(2);
    expect(distanciaEntreTons('D', 'C')).toBe(-2);
    expect(distanciaEntreTons('C', 'F#')).toBe(6);
  });
});

describe('hinários reais', () => {
  for (const id of ['cc', 'harpa']) {
    it(`${id}: todos os hinos são lidos sem perder texto nem acordes`, () => {
      const { hinos } = carregar(id);
      expect(hinos.length).toBeGreaterThan(500);
      for (const h of hinos) {
        const cifra = lerCifra(h.partes);
        const fonte = h.partes.flatMap((p) => p.linhas).join(' ');
        const acordesFonte = (fonte.match(/\[[^\]]+\]/g) ?? []).length;
        let acordes = 0;
        for (const p of cifra.partes) for (const l of p.linhas) for (const w of l) for (const s of w) if (s.acorde) acordes++;
        // Nenhum acorde some nem aparece a mais.
        expect(acordes, `${id} ${h.numero}`).toBe(acordesFonte - (fonte.match(/\[\s*\]/g) ?? []).length);
        // Todo acorde reconhecido transpõe e volta ao mesmo acorde (mesma nota, mesma qualidade, mesmo baixo).
        for (const a of acordesDaCifra(cifra)) {
          const original = lerAcorde(a);
          if (!original) continue;
          const volta = lerAcorde(transporAcorde(transporAcorde(a, 3, 'F'), -3, h.tom || 'C'));
          expect(volta, `${id} ${h.numero} ${a}`).toEqual(original);
        }
      }
    });
  }

  it('o hino 417 tem o coro e as estrofes esperados', () => {
    const h = carregar('cc').hinos.find((x) => x.numero === 417)!;
    expect(h.titulo).toBe('Brilha no Viver');
    const c = lerCifra(h.partes);
    expect(c.partes.some((p) => p.tipo === 'coro')).toBe(true);
    expect(textoDaLinha(c.partes[0]!.linhas[0]!)).toMatch(/^Não somente pra fazer um feito singular/);
  });
});

describe('texto para WhatsApp', () => {
  it('alinha os acordes sobre a letra e marca as partes', () => {
    const c = lerCifra([{ tipo: 'coro', linhas: ['[D]Brilha no [D/F#]meio'] }]);
    const t = cifraEmTexto(c, { titulo: 'Brilha no Viver', comAcordes: true });
    expect(t).toContain('*Coro*');
    expect(t).toContain('D         D/F#\nBrilha no meio');
    expect(cifraEmTexto(c, { titulo: 'x', comAcordes: false })).toContain('Brilha no meio');
  });
});

describe('diagramas', () => {
  it('piano: notas do acorde, com o baixo primeiro', () => {
    expect(diagramaPiano('D')!.notas).toEqual(['D', 'F#', 'A']);
    expect(diagramaPiano('D/F#')!.notas).toEqual(['D', 'F#', 'A']);
    expect(diagramaPiano('C/E')!.notas[0]).toBe('C');
    expect(diagramaPiano('G/B')!.notas).toEqual(['G', 'B', 'D']);
    expect(diagramaPiano('C/D')!.notas).toEqual(['D', 'C', 'E', 'G']);
  });

  it('intervalos da notação de hinário', () => {
    expect(intervalosDoAcorde('')).toEqual([0, 4, 7]);
    expect(intervalosDoAcorde('m')).toEqual([0, 3, 7]);
    expect(intervalosDoAcorde('7M')).toEqual([0, 4, 7, 11]);
    expect(intervalosDoAcorde('7+')).toEqual([0, 4, 7, 11]);
    expect(intervalosDoAcorde('°')).toEqual([0, 3, 6, 9]);
    expect(intervalosDoAcorde('m7(b5)')).toEqual([0, 3, 6, 10]);
    expect(intervalosDoAcorde('4')).toEqual([0, 5, 7]);
    expect(intervalosDoAcorde('7/9')).toEqual([0, 2, 4, 7, 10]);
    expect(intervalosDoAcorde('5+')).toEqual([0, 4, 8]);
  });

  it('violão: forma aberta quando existe, pestana quando não', () => {
    expect(diagramaViolao('D')).toMatchObject({ casas: [-1, -1, 0, 2, 3, 2], pestana: null });
    expect(diagramaViolao('F#m')).toMatchObject({ casas: [2, 4, 4, 2, 2, 2], pestana: 2 });
    expect(diagramaViolao('Bb')).toMatchObject({ pestana: 1 });
    // Baixo invertido sem forma própria usa o acorde base.
    expect(diagramaViolao('E/G#')).toMatchObject({ nome: 'E/G#', casas: [0, 2, 2, 1, 0, 0] });
    // Diminuto com a fundamental na 4ª corda: G° = x x 5 6 5 6.
    expect(diagramaViolao('G°')!.casas).toEqual([-1, -1, 5, 6, 5, 6]);
  });
});
