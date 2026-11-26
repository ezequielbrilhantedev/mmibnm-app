import { useEffect, useRef } from 'react';

/** Mantém a tela ligada enquanto `ativo` (rolagem, modo palco, preferência). */
export function useTelaLigada(ativo: boolean) {
  useEffect(() => {
    if (!ativo || !('wakeLock' in navigator)) return;
    let trava: WakeLockSentinel | null = null;
    let vivo = true;
    const pedir = async () => {
      try {
        trava = await navigator.wakeLock.request('screen');
      } catch {
        // O navegador pode negar (bateria fraca, aba em segundo plano); a leitura segue normal.
      }
    };
    const aoVoltar = () => {
      if (vivo && document.visibilityState === 'visible') void pedir();
    };
    void pedir();
    document.addEventListener('visibilitychange', aoVoltar);
    return () => {
      vivo = false;
      document.removeEventListener('visibilitychange', aoVoltar);
      void trava?.release();
    };
  }, [ativo]);
}

/** Rolagem automática da página em `velocidade` px/s; chama `aoTerminar` no fim. */
export function useRolagemAutomatica(ativo: boolean, velocidade: number, aoTerminar: () => void) {
  const fim = useRef(aoTerminar);
  useEffect(() => {
    fim.current = aoTerminar;
  });
  useEffect(() => {
    if (!ativo) return;
    let anterior = performance.now();
    let acumulado = 0;
    let quadro = requestAnimationFrame(function passo(agora) {
      acumulado += ((agora - anterior) / 1000) * velocidade;
      anterior = agora;
      if (acumulado >= 1) {
        const px = Math.floor(acumulado);
        acumulado -= px;
        window.scrollBy(0, px);
      }
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (window.scrollY >= max - 2) {
        fim.current();
        return;
      }
      quadro = requestAnimationFrame(passo);
    });
    return () => cancelAnimationFrame(quadro);
  }, [ativo, velocidade]);
}

/** A barra de cima recolhe ao rolar para baixo e volta ao rolar para cima. */
export function useRecolherAoRolar(aoMudar: (recolhido: boolean) => void) {
  const cb = useRef(aoMudar);
  useEffect(() => {
    cb.current = aoMudar;
  });
  useEffect(() => {
    let ultimo = window.scrollY;
    const rolar = () => {
      const y = window.scrollY;
      if (Math.abs(y - ultimo) < 8) return;
      cb.current(y > ultimo && y > 80);
      ultimo = y;
    };
    window.addEventListener('scroll', rolar, { passive: true });
    return () => window.removeEventListener('scroll', rolar);
  }, []);
}
