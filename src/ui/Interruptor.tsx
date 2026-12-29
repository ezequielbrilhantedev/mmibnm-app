/** Liga e desliga na hora, sem botão de salvar. */
export function Interruptor({ ligado, aoMudar, rotulo, disabled }: { ligado: boolean; aoMudar: (v: boolean) => void; rotulo: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ligado}
      aria-label={rotulo}
      disabled={disabled}
      onClick={() => aoMudar(!ligado)}
      className="-my-2 inline-flex min-h-12 shrink-0 items-center disabled:opacity-55"
    >
      <span className={`flex h-8 w-13 rounded-full p-1 transition-colors ${ligado ? 'justify-end bg-primaria' : 'bg-borda-forte'}`}>
        <span className={`size-6 rounded-full ${ligado ? 'bg-sobre-primaria' : 'bg-white'}`} />
      </span>
    </button>
  );
}
