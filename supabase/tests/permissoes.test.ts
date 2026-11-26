// @vitest-environment node
import { beforeAll, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { como, criarBanco, criarMembro, recusa } from './banco';

let db: PGlite;
let principal: string;
let admSetlist: string;
let admSemSecao: string;
let membro: string;
let pendente: string;
let rascunho: string;
let publicado: string;
let culto: string;

const linhas = async (p: Promise<{ rows: unknown[] }>) => (await p).rows.length;
const afetadas = async (p: Promise<{ affectedRows?: number }>) => (await p).affectedRows ?? 0;

beforeAll(async () => {
  db = await criarBanco();
  principal = await criarMembro(db, { nome: 'Pr. Principal', papel: 'principal' });
  admSetlist = await criarMembro(db, { nome: 'Bruno Lima', papel: 'adm', secoes: ['playlist', 'hinos'] });
  admSemSecao = await criarMembro(db, { nome: 'Carla Mendes', papel: 'adm', secoes: ['inventario'] });
  membro = await criarMembro(db, { nome: 'Ana Souza' });
  pendente = await criarMembro(db, { nome: 'Novo Cadastro', aprovado: false });

  const r = await db.query<{ id: string }>(
    `insert into setlists (inicio, fim, tema, status) values ('2026-11-25','2026-11-29','Brilhe a vossa luz','publicado'),
     ('2026-12-02','2026-12-06','Rascunho','rascunho') returning id`,
  );
  publicado = r.rows[0]!.id;
  rascunho = r.rows[1]!.id;
  const ev = await db.query<{ id: string }>(
    `insert into setlist_eventos (setlist_id, nome, data) values ($1, 'Culto da noite', '2026-11-29') returning id`,
    [publicado],
  );
  await db.query(`insert into setlist_itens (evento_id, hinario, hino_numero, tom) values ($1, 'cc', 417, 'D')`, [
    ev.rows[0]!.id,
  ]);
  const c = await db.query<{ id: string }>(`insert into cultos (data, nome) values ('2026-11-29','Culto da noite') returning id`);
  culto = c.rows[0]!.id;
  await db.query(`insert into escala_atribuicoes (culto_id, funcao, membro_id) values ($1, 'Violão', $2)`, [culto, membro]);
});

describe('leitura de conteúdo interno', () => {
  it('anônimo e membro não aprovado não leem nada', async () => {
    expect(await como(db, null, (tx) => linhas(tx.query('select * from setlists').catch(() => ({ rows: [] }))))).toBe(0);
    expect(await como(db, pendente, (tx) => linhas(tx.query('select * from setlists')))).toBe(0);
    expect(await como(db, pendente, (tx) => linhas(tx.query('select * from cultos')))).toBe(0);
  });

  it('membro não aprovado vê só o próprio cadastro (tela "aguardando aprovação")', async () => {
    const r = await como(db, pendente, (tx) => tx.query<{ id: string }>('select id from membros'));
    expect(r.rows.map((x) => x.id)).toEqual([pendente]);
  });

  it('membro aprovado vê setlist publicado, mas não rascunho', async () => {
    const r = await como(db, membro, (tx) => tx.query<{ id: string }>('select id from setlists'));
    expect(r.rows.map((x) => x.id)).toEqual([publicado]);
    expect(await como(db, membro, (tx) => linhas(tx.query('select * from setlist_itens')))).toBe(1);
  });

  it('ADM com a seção Setlist vê rascunhos', async () => {
    expect(await como(db, admSetlist, (tx) => linhas(tx.query('select * from setlists')))).toBe(2);
    expect(await como(db, admSemSecao, (tx) => linhas(tx.query('select * from setlists')))).toBe(1);
  });
});

describe('papéis', () => {
  it('membro não se promove a ADM nem se aprova', async () => {
    await recusa(como(db, membro, (tx) => tx.query(`update membros set papel = 'principal' where id = $1`, [membro])));
    await recusa(como(db, pendente, (tx) => tx.query(`update membros set aprovado = true where id = $1`, [pendente])));
  });

  it('membro edita o próprio nome, mas não o de outro', async () => {
    expect(await como(db, membro, (tx) => afetadas(tx.query(`update membros set nome = 'Ana S.' where id = $1`, [membro])))).toBe(1);
    expect(await como(db, membro, (tx) => afetadas(tx.query(`update membros set nome = 'X' where id = $1`, [admSetlist])))).toBe(0);
  });

  it('cadastro novo nasce como membro não aprovado, mesmo pedindo outro papel', async () => {
    const id = crypto.randomUUID();
    await db.query('insert into auth.users (id) values ($1)', [id]);
    const r = await como(db, id, (tx) =>
      tx.query<{ papel: string; aprovado: boolean }>(
        `insert into membros (id, nome, papel, aprovado) values ($1, 'Esperto', 'principal', true) returning papel, aprovado`,
        [id],
      ),
    );
    expect(r.rows[0]).toEqual({ papel: 'membro', aprovado: false });
  });

  it('só o ADM principal libera seções e aprova cadastros', async () => {
    await recusa(como(db, admSetlist, (tx) => tx.query(`insert into permissoes_secao values ($1, 'financeiro')`, [admSetlist])));
    expect(await como(db, principal, (tx) => afetadas(tx.query(`update membros set aprovado = true where id = $1`, [pendente])))).toBe(1);
  });

  it('ADM secundário não tem seção que não foi liberada', async () => {
    const r = await como(db, admSemSecao, (tx) =>
      tx.query<{ a: boolean; b: boolean }>(`select tem_secao('inventario') a, tem_secao('playlist') b`),
    );
    expect(r.rows[0]).toEqual({ a: true, b: false });
  });
});

describe('setlist', () => {
  it('membro não cria setlist; ADM com a seção cria', async () => {
    await recusa(como(db, membro, (tx) => tx.query(`insert into setlists (inicio, fim) values ('2027-01-01','2027-01-03')`)));
    await recusa(como(db, admSemSecao, (tx) => tx.query(`insert into setlists (inicio, fim) values ('2027-01-01','2027-01-03')`)));
    expect(await como(db, admSetlist, (tx) => afetadas(tx.query(`insert into setlists (inicio, fim) values ('2027-01-01','2027-01-03')`)))).toBe(1);
  });

  it('publicar exige permissão e ao menos uma música', async () => {
    await recusa(como(db, membro, (tx) => tx.query('select publicar_setlist($1)', [rascunho])));
    const msg = await recusa(como(db, admSetlist, (tx) => tx.query('select publicar_setlist($1)', [rascunho])));
    expect(msg).toMatch(/ao menos uma música/);
  });

  it('item é música OU hino, nunca os dois nem nenhum', async () => {
    const ev = await db.query<{ id: string }>(`select id from setlist_eventos limit 1`);
    await recusa(db.query(`insert into setlist_itens (evento_id) values ($1)`, [ev.rows[0]!.id]));
  });
});

describe('ao vivo, presença e favoritos', () => {
  it('só quem tem Hinos ou Setlist conduz o Ao vivo', async () => {
    expect(await como(db, membro, (tx) => afetadas(tx.query(`update ao_vivo set ativo = true`)))).toBe(0);
    expect(await como(db, admSetlist, (tx) => afetadas(tx.query(`update ao_vivo set ativo = true, conduzido_por = $1`, [admSetlist])))).toBe(1);
  });

  it('membro confirma a própria presença e não a de outro', async () => {
    expect(await como(db, membro, (tx) => afetadas(tx.query(`insert into presencas (membro_id, culto_id, status) values ($1, $2, 'vou')`, [membro, culto])))).toBe(1);
    await recusa(como(db, membro, (tx) => tx.query(`insert into presencas (membro_id, culto_id, status) values ($1, $2, 'vou')`, [admSetlist, culto])));
    await recusa(como(db, pendente, (tx) => tx.query(`insert into presencas (membro_id, culto_id, status) values ($1, $2, 'vou')`, [pendente, culto])));
  });

  it('favoritos são só do próprio membro', async () => {
    await db.query(`insert into favoritos (membro_id, ref) values ($1, 'cc:417')`, [admSetlist]);
    expect(await como(db, membro, (tx) => linhas(tx.query('select * from favoritos')))).toBe(0);
    expect(await como(db, membro, (tx) => afetadas(tx.query(`insert into favoritos (membro_id, ref) values ($1, 'harpa:1')`, [membro])))).toBe(1);
    await recusa(como(db, membro, (tx) => tx.query(`insert into favoritos (membro_id, ref) values ($1, 'qualquer coisa')`, [membro])));
  });
});
