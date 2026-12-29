import { Search, Star } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { corresponde, letraInicial } from '../core/busca';
import { pecaDeHino, pecaDeMusica, useFavoritos, useHinario, useMusicas } from '../data/consultas';
import type { HinarioId, Peca } from '../data/tipos';
import { BarraTopo } from '../ui/BarraTopo';
import { Botao } from '../ui/Botao';
import { CampoBusca } from '../ui/Campo';
import { Chip } from '../ui/Chip';
import { ErroCarregar, Esqueleto, Vazio } from '../ui/estados';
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
        valor={aba}
        aoMudar={trocarAba}
        opcoes={[
          { valor: 'musicas', rotulo: 'Músicas' },
          { valor: 'cc', rotulo: 'Cantor Cristão' },
          { valor: 'harpa', rotulo: 'Harpa' },
        ]}
      />

      <CampoBusca
        className="mt-4"
        valor={busca}
        aoMudar={(v) => {
          setBusca(v);
          setLimite(PAGINA);
        }}
        rotulo="Buscar no repertório"
        placeholder={aba === 'musicas' ? 'Buscar título ou artista' : 'Número ou título do hino'}
      />

      <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
        <Chip ativo={soFavoritos} icone={<Star size={16} aria-hidden className={soFavoritos ? 'fill-current' : ''} />} onClick={() => setSoFavoritos(!soFavoritos)}>
          Favoritos
        </Chip>
        {letras.map((l) => (
          <Chip
            key={l}
            ativo={letra === l}
            aria-label={`Letra ${l}`}
            className="px-0"
            onClick={() => {
              setLetra(letra === l ? null : l);
              setLimite(PAGINA);
            }}
          >
            {l}
          </Chip>
        ))}
      </div>

      <div className="mt-3">
        {fonteAtual.isLoading ? (
          <Esqueleto linhas={7} />
        ) : fonteAtual.error ? (
          <ErroCarregar oQue={aba === 'musicas' ? 'as músicas' : 'o hinário'} tentar={() => void fonteAtual.refetch()} />
        ) : filtradas.length === 0 ? (
          <Vazio
            Icone={soFavoritos && !termo ? Star : Search}
            titulo={soFavoritos && !termo ? 'Guarde aqui o que você mais usa' : 'Nada encontrado'}
            texto={
              soFavoritos && !termo
                ? 'Ao abrir uma música ou um hino, toque em Mais e depois em Favoritar.'
                : 'Tente outra palavra ou procure um trecho da letra na busca geral.'
            }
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
