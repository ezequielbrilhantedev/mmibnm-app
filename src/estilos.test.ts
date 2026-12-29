// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Confere no próprio CSS que cada par de cores usado nas telas dá para ler (WCAG AA).
const css = readFileSync('src/estilos.css', 'utf8');

function tokens(seletor: string): Record<string, string> {
  const ini = css.indexOf(`${seletor} {`);
  const bloco = css.slice(ini, css.indexOf('}', ini));
  return Object.fromEntries([...bloco.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1]!, m[2]!]));
}

const claro = tokens(':root');
const temas = { claro, escuro: { ...claro, ...tokens("[data-theme='dark']") } };

function luminancia(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contraste(a: string, b: string): number {
  const [x, y] = [luminancia(a), luminancia(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

const TEXTO: [string, string[]][] = [
  ['text', ['bg', 'surface', 'surface-2', 'elevado']],
  ['text-2', ['bg', 'surface', 'surface-2']],
  ['apoio', ['bg', 'surface', 'surface-2']],
  ['primary', ['bg', 'surface', 'surface-2', 'primary-soft', 'aba']],
  ['chord', ['bg', 'surface', 'surface-2']],
  ['bg', ['chord']],
  ['accent-text', ['bg', 'surface', 'accent-soft']],
  ['sucesso', ['bg', 'surface']],
  ['alerta', ['bg', 'surface']],
  ['erro', ['bg', 'surface']],
  ['on-primary', ['primary', 'primary-hover']],
  ['on-erro', ['erro']],
  ['on-destaque-2', ['destaque']],
  ['aviso-text', ['aviso-bg']],
  ['aviso-acao', ['aviso-bg']],
];

describe.each(Object.entries(temas))('cores no tema %s', (_nome, t) => {
  it.each(TEXTO.flatMap(([texto, fundos]) => fundos.map((f) => [texto, f] as const)))('%s sobre %s tem contraste de texto', (texto, fundo) => {
    expect(contraste(t[texto]!, t[fundo]!)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(['bg', 'surface'])('borda de campo e botão aparece sobre %s', (fundo) => {
    expect(contraste(t['border-forte']!, t[fundo]!)).toBeGreaterThanOrEqual(3);
  });
});
