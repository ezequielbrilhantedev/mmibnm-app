import { ChevronLeft, Search } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { corresponde, normalizar, posicaoNoTexto, trechoEncontrado } from '../core/busca';
import { lerCifra, textoDaLinha } from '../core/cifra/cifra';
import { pecaDeHino, pecaDeMusica, useHinario, useMusicas } from '../data/consultas';
import type { Peca } from '../data/tipos';
import { BotaoIcone } from '../ui/Botao';
import { CampoBusca } from '../ui/Campo';
import { Chip } from '../ui/Chip';
import { Esqueleto, Vazio } from '../ui/estados';
import { usePreferencia } from '../app/preferencias';
import { ItemRepertorio } from './ItemRepertorio';

interface Indexada {
  peca: Peca;
  letra: string;
}

function indexar(p: Peca): Indexada {
  const letra = lerCifra(p.partes)
    .partes.flatMap((x) => x.linhas.map(textoDaLinha))
    .join(' ');
  return { peca: p, letra };
}

const LIMITE = 8;

/** Busca global: músicas e hinos por número, título ou trecho da letra. */
export default function Busca() {
  const navegar = useNavigate();
  const [busca, setBusca] = useState('');
  const termo = useDeferredValue(busca.trim());
  const [recentes, setRecentes] = usePreferencia<string[]>('mm:buscas', []);
  const musicas = useMusicas();
  const cc = useHinario('cc');
  const harpa = useHinario('harpa');
  const carregando = musicas.isLoading || cc.isLoading || harpa.isLoading;

  const indice = useMemo(
    () => [
      ...(musicas.data ?? []).map((m) => indexar(pecaDeMusica(m))),
      ...(cc.data ?? []).map((h) => indexar(pecaDeHino(h))),
      ...(harpa.data ?? []).map((h) => indexar(pecaDeHino(h))),
    ],
    [musicas.data, cc.data, harpa.data],
  );

  const resultado = useMemo(() => {
    if (normalizar(termo).length < 2 && !/^\d+$/.test(termo)) return null;
    const numero = /^\d+$/.test(termo) ? Number(termo) : null;
    const porTitulo = indice.filter((x) => (numero !== null && x.peca.numero === numero) || corresponde(termo, x.peca.titulo, x.peca.origem));
    const vistos = new Set(porTitulo.map((x) => x.peca.ref));
    const porLetra = numero === null ? indice.filter((x) => !vistos.has(x.peca.ref) && corresponde(termo, x.letra)) : [];
    return {
      musicas: porTitulo.filter((x) => x.peca.tipo === 'musica'),
      hinos: porTitulo.filter((x) => x.peca.tipo === 'hino'),
      trechos: porLetra,
    };
  }, [termo, indice]);

  const lembrar = () => termo && setRecentes([termo, ...recentes.filter((r) => r !== termo)].slice(0, 6));

  return (
    <>
      <div className="flex items-center gap-1 pt-3 pb-2">
        <BotaoIcone rotulo="Voltar" onClick={() => navegar(-1)} className="-ml-3">
          <ChevronLeft aria-hidden />
        </BotaoIcone>
        <CampoBusca className="flex-1" autoFocus valor={busca} aoMudar={setBusca} rotulo="Buscar música, hino ou trecho" />
      </div>

      {!resultado ? (
        recentes.length > 0 && (
          <section className="mt-4">
            <h2 className="text-sobretitulo uppercase text-texto-2">Buscas recentes</h2>
            <ul className="mt-2 flex flex-wrap gap-2">
              {recentes.map((r) => (
                <li key={r}>
                  <Chip onClick={() => setBusca(r)}>{r}</Chip>
                </li>
              ))}
            </ul>
          </section>
        )
      ) : carregando ? (
        <Esqueleto linhas={6} className="mt-4" />
      ) : resultado.musicas.length + resultado.hinos.length + resultado.trechos.length === 0 ? (
        <Vazio Icone={Search} titulo={`Nada com “${termo}”`} texto="Confira a grafia ou tente só uma ou duas palavras do trecho que você lembra." />
      ) : (
        <div className="mt-2 flex flex-col gap-5" onClick={lembrar}>
          <Grupo titulo="Músicas" itens={resultado.musicas} />
          <Grupo titulo="Hinos" itens={resultado.hinos} />
          {resultado.trechos.length > 0 && (
            <section>
              <h2 className="text-sobretitulo uppercase text-texto-2">Trechos de letra</h2>
              <ul className="divide-y divide-borda">
                {resultado.trechos.slice(0, LIMITE * 2).map(({ peca, letra }) => (
                  <li key={peca.ref}>
                    <Link to={`/ler/${peca.ref}`} className="block py-3">
                      <span className="block text-subtitulo">
                        {peca.numero ? `${peca.numero} · ` : ''}
                        {peca.titulo}
                        <span className="text-legenda text-texto-2"> · {peca.origem}</span>
                      </span>
                      <span className="mt-0.5 block text-legenda text-texto-2">
                        <Destaque texto={trechoEncontrado(letra, termo) ?? ''} termo={termo} />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </>
  );
}

function Grupo({ titulo, itens }: { titulo: string; itens: Indexada[] }) {
  if (!itens.length) return null;
  return (
    <section>
      <h2 className="text-sobretitulo uppercase text-texto-2">
        {titulo} <span className="font-semibold">({itens.length})</span>
      </h2>
      <ul className="divide-y divide-borda">
        {itens.slice(0, LIMITE).map(({ peca }) => (
          <li key={peca.ref}>
            <ItemRepertorio peca={peca} para={`/ler/${peca.ref}`} tom={peca.tom} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Marca o primeiro termo da busca dentro do trecho, sem mexer nos acentos. */
function Destaque({ texto, termo }: { texto: string; termo: string }) {
  const p = posicaoNoTexto(texto, termo);
  if (!p) return <>{texto}</>;
  return (
    <>
      {texto.slice(0, p[0])}
      <mark className="rounded bg-primaria-suave px-0.5 font-extrabold text-primaria">{texto.slice(p[0], p[1])}</mark>
      {texto.slice(p[1])}
    </>
  );
}
