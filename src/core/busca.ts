// Busca sem acento e sem caixa: "fernandin" acha "Fernandinho", "o" acha "Ó".
// O termo casa com o COMEÇO de uma palavra: "graça" acha "Graça Inefável", não "Consagração".

export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Cada termo da busca começa alguma palavra dos campos. */
export function corresponde(busca: string, ...campos: (string | null | undefined)[]): boolean {
  const termos = normalizar(busca).split(' ').filter(Boolean);
  if (!termos.length) return true;
  const alvo = ' ' + normalizar(campos.filter(Boolean).join(' '));
  return termos.every((t) => alvo.includes(' ' + t));
}

/** Letra do índice A–Z (acentuadas entram na letra base; números em "#"). */
export function letraInicial(titulo: string): string {
  const c = normalizar(titulo).charAt(0).toUpperCase();
  return /[A-Z]/.test(c) ? c : '#';
}

/**
 * Onde o primeiro termo da busca começa uma palavra do texto ORIGINAL (com acentos), ignorando acento e caixa.
 * Retorna [início, fim) ou null.
 */
export function posicaoNoTexto(texto: string, busca: string): [number, number] | null {
  const termo = normalizar(busca).split(' ').filter(Boolean)[0];
  if (!termo) return null;
  // Versão sem acento com um mapa de posições de volta para o original.
  const mapa: number[] = [];
  let simples = '';
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i]!.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    simples += c;
    for (let k = 0; k < c.length; k++) mapa.push(i);
  }
  let pos = simples.indexOf(termo);
  while (pos > 0 && /[a-z0-9]/.test(simples[pos - 1]!)) pos = simples.indexOf(termo, pos + 1);
  if (pos < 0) return null;
  return [mapa[pos]!, mapa[pos + termo.length - 1]! + 1];
}

/** Trecho da letra em volta do termo encontrado, para mostrar no resultado. */
export function trechoEncontrado(texto: string, busca: string, raio = 36): string | null {
  const p = posicaoNoTexto(texto, busca);
  if (!p) return null;
  const ini = Math.max(0, p[0] - raio);
  const fim = Math.min(texto.length, p[1] + raio);
  return (ini > 0 ? '…' : '') + texto.slice(ini, fim).trim() + (fim < texto.length ? '…' : '');
}
