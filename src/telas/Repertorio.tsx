import { Search, Star, X } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { corresponde, letraInicial } from '../core/busca';
import { pecaDeHino, pecaDeMusica, useFavoritos, useHinario, useMusicas } from '../data/consultas';
import type { HinarioId, Peca } from '../data/tipos';
import { BarraTopo } from '../ui/BarraTopo';
import { Botao } from '../ui/Botao';
import { ErroCarregar, Esqueleto, Vazio } from '../ui/diversos';
import { Segmentado } from '../ui/Segmentado';
import { ItemRepertorio } from './ItemRepertorio';

type Aba = 'musicas' | HinarioId;
const PAGINA = 60;

export default function Repertorio() {
  const [params, setParams] = useSearchParams();
  const aba = (params.get('aba') as Aba) || 'musicas';
  const [busca, setBusca] = useState('');
  const [soFavoritos, setSoFavoritos] = useState(false);
  const [letra, setLetra] = useState<string | null>(null);
  const [limite, setLimite] = useState(PAGINA);
  const termo = useDeferredValue(busca);

  const musicas = useMusicas();
  const hinario = useHinario(aba === 'musicas' ? 'cc' : aba, aba !== 'musicas');
  const favoritos = useFavoritos();

  const fonteAtual = aba === 'musicas' ? musicas : hinario;
  const todas: Peca[] = useMemo(
    () => (aba === 'musicas' ? (musicas.data ?? []).map(pecaDeMusica) : (hinario.data ?? []).map(pecaDeHino)),
    [aba, musicas.data, hinario.data],
  );
  const filtradas = useMemo(() => {
    const fav = new Set(favoritos.data ?? []);
    return todas.filter(
      (p) =>
        (!soFavoritos || fav.has(p.ref)) &&
        (!letra || letraInicial(p.titulo) === letra) &&
        (termo.trim() === '' || (p.numero !== null && String(p.numero) === termo.trim()) || corresponde(termo, p.titulo, p.origem)),
    );
  }, [todas, termo, soFavoritos, letra, favoritos.data]);
  const letras = useMemo(() => [...new Set(todas.map((p) => letraInicial(p.titulo)))].sort(), [todas]);

  const trocarAba = (a: Aba) => {
    setParams(a === 'musicas' ? {} : { aba: a }, { replace: true });
    setLetra(null);
    setLimite(PAGINA);
  };

  return (
    <>
      <BarraTopo titulo="Repertório" />
      <Segmentado
        rotulo="Repertório"
        compacto
        valor={aba}
        aoMudar={trocarAba}
        opcoes={[
          { valor: 'musicas', rotulo: 'Músicas' },
          { valor: 'cc', rotulo: 'Cantor Cristão' },
          { valor: 'harpa', rotulo: 'Harpa' },
        ]}
      />

      <label className="mt-4 flex min-h-12 items-center gap-2 rounded-xl border border-borda bg-surface px-3 focus-within:border-primaria">
        <Search size={20} className="text-apoio" aria-hidden />
        <input
          value={busca}
          onChange={(e) => {
            setBusca(e.target.value);
            setLimite(PAGINA);
          }}
          placeholder={aba === 'musicas' ? 'Buscar título ou artista' : 'Número ou título do hino'}
          inputMode={aba === 'musicas' ? 'search' : 'text'}
          className="min-w-0 flex-1 bg-transparent text-corpo outline-none placeholder:text-apoio"
          aria-label="Buscar no repertório"
        />
        {busca && (
          <button type="button" aria-label="Limpar busca" onClick={() => setBusca('')} className="text-apoio">
            <X size={18} />
          </button>
        )}
      </label>

      <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
        <button
          type="button"
          aria-pressed={soFavoritos}
          onClick={() => setSoFavoritos(!soFavoritos)}
          className={`flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[14px] font-bold ${
            soFavoritos ? 'border-primaria bg-primaria-suave text-primaria' : 'border-borda text-texto-2'
          }`}
        >
          <Star size={15} aria-hidden className={soFavoritos ? 'fill-current' : ''} /> Favoritos
        </button>
        {letras.map((l) => (
          <button
            key={l}
            type="button"
            aria-pressed={letra === l}
            aria-label={`Letra ${l}`}
            onClick={() => {
              setLetra(letra === l ? null : l);
              setLimite(PAGINA);
            }}
            className={`flex size-10 shrink-0 items-center justify-center rounded-full border text-[14px] font-bold ${
              letra === l ? 'border-primaria bg-primaria text-sobre-primaria' : 'border-borda text-texto-2'
            }`}
          >
            {l}
          </button>
        ))}
      </div>

      <div className="mt-3">
        {fonteAtual.isLoading ? (
          <Esqueleto linhas={7} />
        ) : fonteAtual.error ? (
          <ErroCarregar erro={fonteAtual.error} tentar={() => void fonteAtual.refetch()} />
        ) : filtradas.length === 0 ? (
          <Vazio
            titulo={soFavoritos && !termo ? 'Nenhum favorito aqui ainda' : 'Nada encontrado'}
            texto={soFavoritos && !termo ? 'Na música ou hino, toque em Mais → Favoritar.' : 'Tente outra palavra ou um trecho da letra na busca geral.'}
          />
        ) : (
          <>
            <p className="mb-1 text-legenda text-texto-2">{filtradas.length === 1 ? '1 item' : `${filtradas.length} itens`}</p>
            <ul className="divide-y divide-borda">
              {filtradas.slice(0, limite).map((p) => (
                <li key={p.ref}>
                  <ItemRepertorio peca={p} para={`/ler/${p.ref}`} tom={p.tom} />
                </li>
              ))}
            </ul>
            {filtradas.length > limite && (
              <Botao variante="secundario" largo className="mt-3" onClick={() => setLimite(limite + PAGINA)}>
                Carregar mais
              </Botao>
            )}
          </>
        )}
      </div>
    </>
  );
}
