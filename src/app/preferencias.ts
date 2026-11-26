// Preferências deste aparelho (tema, tamanho da fonte, Cifra/Letra). Ficam só no aparelho.
import { useCallback, useEffect, useSyncExternalStore } from 'react';

const ouvintes = new Set<() => void>();

function ler<T>(chave: string, padrao: T): T {
  try {
    const v = localStorage.getItem(chave);
    return v === null ? padrao : (JSON.parse(v) as T);
  } catch {
    return padrao;
  }
}

export function usePreferencia<T>(chave: string, padrao: T): [T, (v: T) => void] {
  const bruto = useSyncExternalStore(
    (cb) => {
      ouvintes.add(cb);
      return () => ouvintes.delete(cb);
    },
    () => {
      try {
        return localStorage.getItem(chave);
      } catch {
        return null;
      }
    },
  );
  const valor = bruto === null ? padrao : ler(chave, padrao);
  const definir = useCallback(
    (v: T) => {
      try {
        localStorage.setItem(chave, JSON.stringify(v));
      } catch {
        // Sem armazenamento: a preferência vale só até fechar o app.
      }
      ouvintes.forEach((cb) => cb());
    },
    [chave],
  );
  return [valor, definir];
}

export type Tema = 'claro' | 'escuro' | 'auto';

export function aplicarTema(tema: Tema) {
  const escuro = tema === 'escuro' || (tema === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = escuro ? 'dark' : 'light';
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', escuro ? '#0A0F0C' : '#FAF8F4');
}

/** Tema do app inteiro. O index.html aplica antes de pintar; aqui acompanha mudanças. */
export function useTema(): [Tema, (t: Tema) => void] {
  const [tema, setTema] = usePreferencia<Tema>('mm:tema', 'auto');
  useEffect(() => {
    aplicarTema(tema);
    if (tema !== 'auto') return;
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const mudar = () => aplicarTema('auto');
    mq.addEventListener('change', mudar);
    return () => mq.removeEventListener('change', mudar);
  }, [tema]);
  return [tema, setTema];
}

export const FONTE_MIN = 16;
export const FONTE_MAX = 28;
