import { CalendarCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import { dataISO, dataLonga } from '../core/calendario';
import { useCultos, usePresencas, useSessao } from '../data/consultas';
import { temSecao, type Culto, type Presenca } from '../data/tipos';
import { BarraTopo } from '../ui/BarraTopo';
import { Botao } from '../ui/Botao';
import { Cartao } from '../ui/diversos';
import { ErroCarregar, Esqueleto, Vazio } from '../ui/estados';
import { Segmentado } from '../ui/Segmentado';
import { EtiquetaPresenca, PresencaSheet } from './PresencaSheet';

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
          <ErroCarregar oQue="a escala" tentar={() => void cultos.refetch()} />
        ) : lista.length === 0 ? (
          <Vazio
            Icone={CalendarCheck}
            titulo={filtro === 'minhas' ? 'Você não está na escala por enquanto' : 'A próxima escala ainda não saiu'}
            texto={filtro === 'minhas' ? 'Quando o líder colocar você em um culto, ele aparece aqui.' : 'Quando o líder publicar, você vê aqui quem serve em cada culto.'}
          />
        ) : (
          lista.map((c) => {
            const minha = c.atribuicoes.find((a) => a.membroId === eu?.id);
            const minhaPresenca = presencaDe(eu?.id ?? null, c.id);
            const passado = c.data < hoje;
            return (
              <Cartao key={c.id} className={minha ? 'border-dourado' : ''}>
                <p className="text-legenda text-texto-2">{dataLonga(c.data)}</p>
                <h2 className="text-subtitulo">{c.nome}</h2>
                <dl className="mt-3 flex flex-col gap-2">
                  {c.atribuicoes.map((a, i) => {
                    const voce = a.membroId === eu?.id;
                    const p = presencaDe(a.membroId, c.id);
                    return (
                      <div key={i} className="flex items-center gap-2">
                        <dt className="w-19 shrink-0 text-legenda text-texto-2">{a.funcao}</dt>
                        <dd
                          className={`flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-1.5 text-corpo font-semibold ${
                            voce ? 'bg-dourado-suave font-extrabold text-dourado-texto' : ''
                          }`}
                        >
                          <span className="min-w-0 flex-1">{voce ? `${a.nome} (você)` : a.nome}</span>
                          {veStatus && a.membroId && <EtiquetaPresenca presenca={p} />}
                        </dd>
                      </div>
                    );
                  })}
                </dl>
                {minha && !passado && (
                  <div className="mt-4 flex items-center gap-3">
                    <span className="flex-1">
                      <EtiquetaPresenca presenca={minhaPresenca} minha />
                    </span>
                    <Botao variante="secundario" onClick={() => setAberto({ culto: c, funcao: minha.funcao })}>
                      {minhaPresenca ? 'Mudar resposta' : 'Confirmar presença'}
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
