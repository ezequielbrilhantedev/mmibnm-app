import { ChevronLeft, Search, X } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { corresponde, normalizar, posicaoNoTexto, trechoEncontrado } from '../core/busca';
import { lerCifra, textoDaLinha } from '../core/cifra/cifra';
import { pecaDeHino, pecaDeMusica, useHinario, useMusicas } from '../data/consultas';
import type { Peca } from '../data/tipos';
import { BotaoIcone } from '../ui/Botao';
import { Esqueleto, Vazio } from '../ui/diversos';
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
        <label className="flex min-h-12 flex-1 items-center gap-2 rounded-xl border border-borda bg-surface px-3 focus-within:border-primaria">
          <Search size={20} className="text-apoio" aria-hidden />
          <input
            autoFocus
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar música, hino ou trecho"
            className="min-w-0 flex-1 bg-transparent text-corpo outline-none placeholder:text-apoio"
            aria-label="Buscar música, hino ou trecho"
            enterKeyHint="search"
          />
          {busca && (
            <button type="button" aria-label="Limpar" onClick={() => setBusca('')} className="text-apoio">
              <X size={18} />
            </button>
          )}
        </label>
      </div>

      {!resultado ? (
        recentes.length > 0 && (
          <section className="mt-4">
            <h2 className="text-sobretitulo uppercase text-texto-2">Buscas recentes</h2>
            <ul className="mt-2 flex flex-wrap gap-2">
              {recentes.map((r) => (
                <li key={r}>
                  <button type="button" onClick={() => setBusca(r)} className="min-h-10 rounded-full border border-borda px-3.5 text-[14px] font-semibold">
                    {r}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )
      ) : carregando ? (
        <Esqueleto linhas={6} className="mt-4" />
      ) : resultado.musicas.length + resultado.hinos.length + resultado.trechos.length === 0 ? (
        <div className="mt-4">
          <Vazio titulo={`Nada encontrado para “${termo}”`} texto="Confira a grafia ou tente um trecho menor da letra." />
        </div>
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
                      <span className="block font-bold">
                        {peca.numero ? `${peca.numero} · ` : ''}
                        {peca.titulo}
                        <span className="font-normal text-texto-2"> · {peca.origem}</span>
                      </span>
                      <span className="mt-0.5 block text-[14px] text-texto-2">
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
      <mark className="rounded bg-dourado-suave px-0.5 font-bold text-texto">{texto.slice(p[0], p[1])}</mark>
      {texto.slice(p[1])}
    </>
  );
}
