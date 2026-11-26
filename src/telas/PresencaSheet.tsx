import { Check, X } from 'lucide-react';
import { useState } from 'react';
import { dataLonga } from '../core/calendario';
import { useConfirmarPresenca } from '../data/consultas';
import type { Culto, Presenca, StatusPresenca } from '../data/tipos';
import { Botao } from '../ui/Botao';
import { Sheet } from '../ui/Sheet';
import { useToast } from '../ui/Toast';

export function textoPresenca(p: Presenca | undefined): string {
  if (!p) return 'Aguardando você';
  return p.status === 'vou' ? 'Presença confirmada' : 'Você avisou que não vai';
}

/** Vou / Não vou + observação opcional. */
export function PresencaSheet({
  culto,
  funcao,
  atual,
  aoFechar,
}: {
  culto: Culto | null;
  funcao: string;
  atual: Presenca | undefined;
  aoFechar: () => void;
}) {
  const [status, setStatus] = useState<StatusPresenca | null>(atual?.status ?? null);
  const [obs, setObs] = useState(atual?.observacao ?? '');
  const confirmar = useConfirmarPresenca();
  const toast = useToast();
  if (!culto) return null;

  const opcao = (v: StatusPresenca, rotulo: string, Icone: typeof Check) => (
    <button
      type="button"
      role="radio"
      aria-checked={status === v}
      onClick={() => setStatus(v)}
      className={`flex min-h-16 flex-1 items-center justify-center gap-2 rounded-2xl border-2 text-[16px] font-bold transition-colors ${
        status === v ? 'border-primaria bg-primaria-suave text-primaria' : 'border-borda text-texto'
      }`}
    >
      <Icone size={20} aria-hidden /> {rotulo}
    </button>
  );

  return (
    <Sheet aberto aoFechar={aoFechar} titulo="Confirmar presença" descricao={`${funcao} · ${culto.nome} · ${dataLonga(culto.data)}`}>
      <div role="radiogroup" aria-label="Você vai?" className="flex gap-3">
        {opcao('vou', 'Vou', Check)}
        {opcao('nao_vou', 'Não vou', X)}
      </div>
      <label className="mt-4 block">
        <span className="text-legenda text-texto-2">Observação (opcional)</span>
        <textarea
          value={obs}
          maxLength={280}
          onChange={(e) => setObs(e.target.value)}
          rows={2}
          placeholder={status === 'nao_vou' ? 'Ex.: estarei viajando' : 'Ex.: chego às 18h30'}
          className="mt-1 w-full rounded-xl border border-borda bg-bg p-3 text-corpo outline-none focus:border-primaria"
        />
      </label>
      {confirmar.error && (
        <p role="alert" className="mt-2 text-legenda text-erro">
          Não deu para salvar: {(confirmar.error as Error).message}
        </p>
      )}
      <Botao
        largo
        className="mt-4"
        disabled={!status || confirmar.isPending}
        onClick={() =>
          status &&
          confirmar.mutate(
            { cultoId: culto.id, status, observacao: obs.trim() },
            {
              onSuccess: () => {
                toast(status === 'vou' ? 'Presença confirmada' : 'Aviso enviado ao líder');
                aoFechar();
              },
            },
          )
        }
      >
        {confirmar.isPending ? 'Enviando…' : 'Enviar'}
      </Botao>
    </Sheet>
  );
}
