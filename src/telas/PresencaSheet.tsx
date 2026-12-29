import { Check, X } from 'lucide-react';
import { useState } from 'react';
import { dataLonga } from '../core/calendario';
import { useConfirmarPresenca } from '../data/consultas';
import type { Culto, Presenca, StatusPresenca } from '../data/tipos';
import { Botao } from '../ui/Botao';
import { AreaDeTexto } from '../ui/Campo';
import { Etiqueta } from '../ui/Etiqueta';
import { Sheet } from '../ui/Sheet';
import { useToast } from '../ui/Toast';

/** Vai, não vai ou ainda não respondeu. `minha` fala com a própria pessoa. */
export function EtiquetaPresenca({ presenca, minha }: { presenca: Presenca | undefined; minha?: boolean }) {
  if (!presenca) return <Etiqueta tipo="pendente">Pendente</Etiqueta>;
  if (presenca.status === 'nao_vou') return <Etiqueta tipo="negada">{minha ? 'Você não vai' : 'Não vai'}</Etiqueta>;
  return <Etiqueta tipo="sucesso">{minha ? 'Você vai' : 'Vai'}</Etiqueta>;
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
      className={`flex min-h-16 flex-1 items-center justify-center gap-2 rounded-2xl border-2 text-corpo font-bold transition-colors ${
        status !== v ? 'border-borda-forte text-texto' : v === 'vou' ? 'border-primaria bg-primaria-suave text-primaria' : 'border-erro text-erro'
      }`}
    >
      <Icone size={20} aria-hidden /> {rotulo}
    </button>
  );

  return (
    <Sheet aberto aoFechar={aoFechar} titulo="Você vai?" descricao={`${funcao} · ${culto.nome} · ${dataLonga(culto.data)}`}>
      <div role="radiogroup" aria-label="Você vai?" className="flex gap-3">
        {opcao('vou', 'Vou', Check)}
        {opcao('nao_vou', 'Não vou', X)}
      </div>
      <div className="mt-5">
        <AreaDeTexto
          rotulo="Recado para o líder (opcional)"
          value={obs}
          maxLength={280}
          onChange={(e) => setObs(e.target.value)}
          rows={2}
          placeholder={status === 'nao_vou' ? 'Ex.: estarei viajando' : 'Ex.: chego às 18h30'}
          erro={confirmar.error && 'Não deu para enviar. Confira sua internet e tente de novo.'}
        />
      </div>
      <Botao
        largo
        className="mt-5"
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
        {confirmar.isPending ? 'Enviando…' : 'Enviar resposta'}
      </Botao>
    </Sheet>
  );
}
