import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';

interface Toast {
  id: number;
  texto: string;
  acao?: { rotulo: string; fazer: () => void };
}

const Ctx = createContext<(texto: string, acao?: Toast['acao']) => void>(() => undefined);

export function useToast() {
  return useContext(Ctx);
}

export function ProvedorToast({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const mostrar = useCallback((texto: string, acao?: Toast['acao']) => {
    clearTimeout(timer.current);
    setToast({ id: Date.now(), texto, acao });
    timer.current = setTimeout(() => setToast(null), acao ? 5000 : 3000);
  }, []);
  return (
    <Ctx.Provider value={mostrar}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-28 z-[60] flex justify-center px-4">
        {toast && (
          <div
            key={toast.id}
            className="pointer-events-auto flex max-w-[420px] items-center gap-4 rounded-xl bg-[#1B1F1C] px-4 py-3 text-[15px] text-white shadow-lg"
          >
            <span>{toast.texto}</span>
            {toast.acao && (
              <button
                type="button"
                className="min-h-10 font-bold text-dourado"
                onClick={() => {
                  toast.acao?.fazer();
                  setToast(null);
                }}
              >
                {toast.acao.rotulo}
              </button>
            )}
          </div>
        )}
      </div>
    </Ctx.Provider>
  );
}
