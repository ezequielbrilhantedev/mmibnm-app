// Dados de exemplo do modo demonstração. As datas acompanham a semana atual,
// para o app sempre mostrar "esta semana" com conteúdo. Pessoas são fictícias.
import { dataISO, inicioDaSemana, somarDias } from '../../core/calendario';
import type { Culto, Membro, Musica, Setlist } from '../tipos';

export function membrosDemo(hoje: string): Membro[] {
  const aniversarioHoje = `1994-${hoje.slice(5)}`;
  const base = { fotoUrl: null, nascimento: null, aprovado: true, secoes: [] as Membro['secoes'] };
  return [
    { ...base, id: 'ana', nome: 'Ana Souza', vocais: [], instrumentos: ['Violão'], papel: 'membro', nascimento: '1998-03-14' },
    { ...base, id: 'bruno', nome: 'Bruno Lima', vocais: ['Vocal'], instrumentos: ['Teclado'], papel: 'principal' },
    { ...base, id: 'carla', nome: 'Carla Mendes', vocais: ['Back vocal'], instrumentos: [], papel: 'membro', nascimento: aniversarioHoje },
    { ...base, id: 'davi', nome: 'Davi Rocha', vocais: [], instrumentos: ['Bateria'], papel: 'adm', secoes: ['escala'] },
    { ...base, id: 'elisa', nome: 'Elisa Martins', vocais: ['Vocal'], instrumentos: [], papel: 'membro' },
    { ...base, id: 'felipe', nome: 'Felipe Araújo', vocais: [], instrumentos: ['Baixo'], papel: 'membro' },
    { ...base, id: 'gabriela', nome: 'Gabriela Nunes', vocais: [], instrumentos: ['Guitarra'], papel: 'membro' },
    { ...base, id: 'novo', nome: 'Novo Cadastro', vocais: [], instrumentos: ['Violão'], papel: 'membro', aprovado: false },
  ];
}

// Letras de exemplo (originais, só para a demonstração).
export const MUSICAS_DEMO: Musica[] = [
  {
    id: 'teu-reino',
    titulo: 'Teu Reino',
    artista: 'Min. Cristo Vivo',
    tom: 'G',
    youtube: null,
    colecoes: ['Adoração'],
    origem: 'culto',
    temAudio: true,
    partes: [
      { tipo: 'estrofe', linhas: ['[G]Letra de exem[D/F#]plo para a demons[Em]tração,', '[C]Venha o teu [G/B]reino em nosso [Am]cora[D]ção.'] },
      { tipo: 'coro', linhas: ['[G]Santo, [D]santo, [Em]santo é o Se[C]nhor,', '[G]Toda a [D]terra canta o teu [C]lou[D]vor.'] },
    ],
  },
  {
    id: 'na-alegria',
    titulo: 'Na Alegria ou na Dor',
    artista: 'Chagas Sobrinho',
    tom: 'C',
    youtube: null,
    colecoes: ['Consagração'],
    origem: 'culto',
    temAudio: true,
    partes: [
      { tipo: 'estrofe', linhas: ['[C]Texto de exem[G/B]plo, só para tes[Am]tar,', '[F]Como a cifra [C/E]quebra a linha sem [Dm]sair do lu[G]gar.'] },
      { tipo: 'coro', linhas: ['[C]Na ale[C7]gria ou na [F]dor,', '[C]Sigo a [G]ti, Se[C]nhor.'] },
    ],
  },
  {
    id: 'grande-fiel',
    titulo: 'Fiel em Todo Tempo',
    artista: 'Exemplo',
    tom: 'D',
    youtube: null,
    colecoes: ['Ceia'],
    origem: 'telegram',
    temAudio: false,
    partes: [{ tipo: 'estrofe', linhas: ['[D]Fiel em todo [A/C#]tempo, [Bm]letra de exem[G]plo,', '[D]Pra mostrar a [A]busca por tre[D]cho.'] }],
  },
];

export function setlistsDemo(hoje: string): Setlist[] {
  const seg = inicioDaSemana(hoje);
  const quarta = somarDias(seg, 2);
  const domingo = somarDias(seg, 6);
  const item = (id: string, ref: string, tom = '') => ({ id, ref, tom });
  return [
    {
      id: 'sl-passada',
      inicio: somarDias(quarta, -7),
      fim: somarDias(domingo, -7),
      nome: '',
      tema: 'Grandes coisas fez o Senhor',
      textoBase: 'Salmo 126:3',
      youtube: null,
      publicado: true,
      eventos: [
        { id: 'p1', nome: 'Culto da noite', data: somarDias(domingo, -7), concluido: true, itens: [item('pi1', 'cc:1', 'D'), item('pi2', 'cc:7', 'F')] },
      ],
    },
    {
      id: 'sl-semana',
      inicio: quarta,
      fim: domingo,
      nome: '',
      tema: 'Brilhe a vossa luz',
      textoBase: 'Mateus 5:16',
      youtube: 'https://www.youtube.com/results?search_query=hino+417+brilha+no+viver',
      publicado: true,
      eventos: [
        {
          id: 'qua',
          nome: 'Quarta-feira',
          data: quarta,
          concluido: quarta < hoje,
          itens: [item('i1', 'cc:20', 'D'), item('i2', 'cc:132'), item('i3', 'm:teu-reino')],
        },
        { id: 'ebd', nome: 'EBD', data: domingo, concluido: false, itens: [item('i4', 'm:na-alegria')] },
        {
          id: 'noite',
          nome: 'Culto da noite',
          data: domingo,
          concluido: false,
          itens: [item('i5', 'cc:417', 'D'), item('i6', 'cc:434')],
        },
      ],
    },
    {
      id: 'sl-proxima',
      inicio: somarDias(quarta, 7),
      fim: somarDias(domingo, 7),
      nome: '',
      tema: 'Ceia do Senhor',
      textoBase: '1 Coríntios 11:26',
      youtube: null,
      publicado: true,
      eventos: [
        { id: 'prox-noite', nome: 'Culto da noite', data: somarDias(domingo, 7), concluido: false, itens: [item('n1', 'harpa:1', 'A'), item('n2', 'm:grande-fiel', 'D'), item('n3', 'cc:291')] },
      ],
    },
    {
      id: 'sl-rascunho',
      inicio: somarDias(quarta, 14),
      fim: somarDias(domingo, 14),
      nome: '',
      tema: 'Rascunho',
      textoBase: '',
      youtube: null,
      publicado: false,
      eventos: [],
    },
  ];
}

export function cultosDemo(hoje: string): Culto[] {
  const seg = inicioDaSemana(hoje);
  const a = (funcao: string, membroId: string, nome: string) => ({ funcao, membroId, nome });
  return [
    {
      id: 'c-qua',
      data: somarDias(seg, 2),
      nome: 'Quarta-feira',
      atribuicoes: [a('Vocal', 'elisa', 'Elisa Martins'), a('Teclado', 'bruno', 'Bruno Lima'), a('Bateria', 'davi', 'Davi Rocha')],
    },
    {
      id: 'c-noite',
      data: somarDias(seg, 6),
      nome: 'Culto da noite',
      atribuicoes: [
        a('Vocal', 'bruno', 'Bruno Lima'),
        a('Back vocal', 'carla', 'Carla Mendes'),
        a('Violão', 'ana', 'Ana Souza'),
        a('Baixo', 'felipe', 'Felipe Araújo'),
        a('Bateria', 'davi', 'Davi Rocha'),
        { funcao: 'Som', membroId: null, nome: 'Irmão Josué' },
      ],
    },
    {
      id: 'c-prox',
      data: somarDias(seg, 13),
      nome: 'Culto da noite',
      atribuicoes: [a('Vocal', 'elisa', 'Elisa Martins'), a('Guitarra', 'gabriela', 'Gabriela Nunes'), a('Teclado', 'bruno', 'Bruno Lima')],
    },
  ];
}

export const hojeDemo = () => dataISO();
