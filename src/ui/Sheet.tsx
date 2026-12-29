import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

/** Bottom sheet: fecha ao tocar fora, no Esc ou ao arrastar para baixo. */
export function Sheet({
  aberto,
  aoFechar,
  titulo,
  descricao,
  children,
}: {
  aberto: boolean;
  aoFechar: () => void;
  titulo: string;
  descricao?: string;
  children: ReactNode;
}) {
  const painel = useRef<HTMLDivElement>(null);
  const inicioToque = useRef<number | null>(null);

  useEffect(() => {
    if (!aberto) return;
    const anterior = document.activeElement as HTMLElement | null;
    painel.current?.focus();
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && aoFechar();
    window.addEventListener('keydown', tecla);
    return () => {
      window.removeEventListener('keydown', tecla);
      anterior?.focus?.();
    };
  }, [aberto, aoFechar]);

  if (!aberto) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="presentation">
      <div className="absolute inset-0 bg-[rgba(5,12,9,0.55)] animate-[fade_150ms_ease-out]" onClick={aoFechar} aria-hidden />
      <div
        ref={painel}
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        tabIndex={-1}
        className="relative max-h-[85dvh] w-full max-w-[560px] overflow-y-auto rounded-t-3xl bg-surface px-5 pt-2 pb-seguro shadow-2xl ring-1 ring-borda outline-none animate-[subir_200ms_ease-out]"
        onTouchStart={(e) => (inicioToque.current = e.touches[0]?.clientY ?? null)}
        onTouchEnd={(e) => {
          const fim = e.changedTouches[0]?.clientY ?? 0;
          if (inicioToque.current !== null && fim - inicioToque.current > 90 && (painel.current?.scrollTop ?? 0) <= 0) aoFechar();
          inicioToque.current = null;
        }}
      >
        <div className="mx-auto mb-5 h-[5px] w-10 rounded-full bg-borda-forte" aria-hidden />
        <h2 className="text-titulo">{titulo}</h2>
        {descricao && <p className="text-pretty text-legenda text-texto-2">{descricao}</p>}
        <div className="mt-5 pb-8">{children}</div>
      </div>
      <style>{`@keyframes subir{from{transform:translateY(24px);opacity:.6}to{transform:none;opacity:1}}@keyframes fade{from{opacity:0}}`}</style>
    </div>,
    document.body,
  );
}
