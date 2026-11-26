import { Check, Clock, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { dataLonga } from '../core/calendario';
import { dataISO } from '../core/calendario';
import { useCultos, usePresencas, useSessao } from '../data/consultas';
import { temSecao, type Culto, type Presenca } from '../data/tipos';
import { BarraTopo } from '../ui/BarraTopo';
import { Botao } from '../ui/Botao';
import { Cartao, ErroCarregar, Esqueleto, Vazio } from '../ui/diversos';
import { Segmentado } from '../ui/Segmentado';
import { PresencaSheet, textoPresenca } from './PresencaSheet';

type Filtro = 'proximas' | 'todas' | 'minhas';

export default function Escala() {
  const { data: eu } = useSessao();
  const cultos = useCultos();
  const presencas = usePresencas();
  const [filtro, setFiltro] = useState<Filtro>('proximas');
  const [aberto, setAberto] = useState<{ culto: Culto; funcao: string } | null>(null);
  const hoje = dataISO();
  const veStatus = temSecao(eu, 'escala');

  const lista = useMemo(() => {
    const ordenados = [...(cultos.data ?? [])].sort((a, b) => a.data.localeCompare(b.data));
    if (filtro === 'todas') return ordenados;
    const futuros = ordenados.filter((c) => c.data >= hoje);
    return filtro === 'minhas' ? futuros.filter((c) => c.atribuicoes.some((a) => a.membroId === eu?.id)) : futuros;
  }, [cultos.data, filtro, hoje, eu]);

  const presencaDe = (membroId: string | null, cultoId: string): Presenca | undefined =>
    presencas.data?.find((p) => p.membroId === membroId && p.cultoId === cultoId);

  return (
    <>
      <BarraTopo titulo="Escala" />
      <Segmentado
        rotulo="Filtrar escala"
        compacto
        valor={filtro}
        aoMudar={setFiltro}
        opcoes={[
          { valor: 'proximas', rotulo: 'Próximas' },
          { valor: 'todas', rotulo: 'Todas' },
          { valor: 'minhas', rotulo: 'Só as minhas' },
        ]}
      />

      <div className="mt-4 flex flex-col gap-4">
        {cultos.isLoading ? (
          <Esqueleto linhas={4} />
        ) : cultos.error ? (
          <ErroCarregar erro={cultos.error} tentar={() => void cultos.refetch()} />
        ) : lista.length === 0 ? (
          <Vazio
            titulo={filtro === 'minhas' ? 'Você não está escalado nos próximos cultos' : 'Nenhum culto na escala'}
            texto="Quando o líder publicar a escala, ela aparece aqui."
          />
        ) : (
          lista.map((c) => {
            const minha = c.atribuicoes.find((a) => a.membroId === eu?.id);
            const minhaPresenca = presencaDe(eu?.id ?? null, c.id);
            const passado = c.data < hoje;
            return (
              <Cartao key={c.id} className={`p-5 ${minha ? 'border-dourado' : ''}`}>
                <p className="text-legenda text-texto-2">{dataLonga(c.data)}</p>
                <h2 className="text-subtitulo">{c.nome}</h2>
                <dl className="mt-3 flex flex-col gap-2">
                  {c.atribuicoes.map((a, i) => {
                    const voce = a.membroId === eu?.id;
                    const p = presencaDe(a.membroId, c.id);
                    return (
                      <div key={i} className="flex items-center gap-3">
                        <dt className="w-24 shrink-0 text-[14px] text-texto-2">{a.funcao}</dt>
                        <dd
                          className={`flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2.5 py-1.5 text-[15px] font-bold ${
                            voce ? 'bg-dourado-suave text-dourado-texto' : 'bg-surface-2'
                          }`}
                        >
                          <span className="truncate">{voce ? `${a.nome} (você)` : a.nome}</span>
                          {veStatus && a.membroId && <StatusMini p={p} />}
                        </dd>
                      </div>
                    );
                  })}
                </dl>
                {minha && !passado && (
                  <div className="mt-4 flex items-center gap-3">
                    <span className="flex flex-1 items-center gap-1.5 text-[14px] text-texto-2">
                      <Clock size={15} aria-hidden /> {textoPresenca(minhaPresenca)}
                    </span>
                    <Botao variante="secundario" onClick={() => setAberto({ culto: c, funcao: minha.funcao })}>
                      {minhaPresenca ? 'Alterar' : 'Confirmar presença'}
                    </Botao>
                  </div>
                )}
              </Cartao>
            );
          })
        )}
      </div>

      {aberto && (
        <PresencaSheet culto={aberto.culto} funcao={aberto.funcao} atual={presencaDe(eu?.id ?? null, aberto.culto.id)} aoFechar={() => setAberto(null)} />
      )}
    </>
  );
}

/** Para o líder da escala: quem confirmou, quem não vai, quem não respondeu. */
function StatusMini({ p }: { p: Presenca | undefined }) {
  if (!p) return <span className="ml-auto text-[12px] font-semibold text-apoio">sem resposta</span>;
  return p.status === 'vou' ? (
    <span className="ml-auto flex items-center gap-0.5 text-[12px] text-sucesso">
      <Check size={14} aria-hidden /> vai
    </span>
  ) : (
    <span className="ml-auto flex items-center gap-0.5 text-[12px] text-erro">
      <X size={14} aria-hidden /> não vai
    </span>
  );
}
