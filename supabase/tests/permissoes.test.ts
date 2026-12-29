// @vitest-environment node
import { beforeAll, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { como, criarBanco, criarMembro, recusa } from './banco';

let db: PGlite;
let principal: string;
let admSetlist: string;
let admEscala: string;
let admMembros: string;
let admSemArea: string;
let membro: string;
let outro: string;
let esperando: string;
let recusado: string;
let pausado: string;
let rascunho: string;
let publicado: string;
let culto: string;
let cultoSemMim: string;

const TODAS = [
  'membros', 'membros_contato', 'permissoes_secao', 'cadastro_decisoes', 'ajudas_entrada', 'musicas', 'setlists',
  'setlist_eventos', 'setlist_itens', 'cultos', 'escala_atribuicoes', 'presencas', 'favoritos',
];

/** Quantas linhas a consulta devolve (ou altera) para quem está logado. */
const conta = (id: string | null, sql: string, params: unknown[] = []) =>
  como(db, id, async (tx) => {
    const r = await tx.query(sql, params);
    return /^\s*select/i.test(sql) ? r.rows.length : (r.affectedRows ?? 0);
  });
const nega = (id: string | null, sql: string, params: unknown[] = []) => recusa(conta(id, sql, params));
const ids = async (id: string, sql: string) => (await como(db, id, (tx) => tx.query<{ id: string }>(sql))).rows.map((x) => x.id).sort();

const CADASTRO = `select salvar_meu_cadastro($1, '(84) 90000-1234', '2001-08-22', '{Tenor}', '{Violão}', '{}') s`;

beforeAll(async () => {
  db = await criarBanco();
  principal = await criarMembro(db, { nome: 'Bruno Lima', papel: 'principal' });
  admSetlist = await criarMembro(db, { nome: 'Elisa Martins', papel: 'adm', secoes: ['setlist'] });
  admEscala = await criarMembro(db, { nome: 'Davi Rocha', papel: 'adm', secoes: ['escala'] });
  admMembros = await criarMembro(db, { nome: 'Carla Mendes', papel: 'adm', secoes: ['membros'] });
  admSemArea = await criarMembro(db, { nome: 'Paulo Reis', papel: 'adm' });
  membro = await criarMembro(db, { nome: 'Ana Souza' });
  outro = await criarMembro(db, { nome: 'Felipe Araújo' });
  esperando = await criarMembro(db, { nome: 'Rafael Nunes', situacao: 'esperando' });
  recusado = await criarMembro(db, { nome: 'Tiago Melo', situacao: 'recusado' });
  // Áreas liberadas de antes não podem valer enquanto o acesso está pausado.
  pausado = await criarMembro(db, { nome: 'Gabriela Nunes', papel: 'adm', situacao: 'pausado', secoes: ['setlist', 'escala', 'membros'] });

  const s = await db.query<{ id: string }>(
    `insert into setlists (inicio, fim, tema, status) values ('2026-11-25','2026-11-29','Brilhe a vossa luz','publicado'),
     ('2026-12-02','2026-12-06','Rascunho','rascunho') returning id`,
  );
  [publicado, rascunho] = s.rows.map((r) => r.id) as [string, string];
  const ev = await db.query<{ id: string }>(
    `insert into setlist_eventos (setlist_id, nome, data) values ($1, 'Culto da noite', '2026-11-29'), ($2, 'Ainda sem música', '2026-12-06') returning id`,
    [publicado, rascunho],
  );
  await db.query(`insert into setlist_itens (evento_id, hinario, hino_numero, tom) values ($1, 'cc', 417, 'D')`, [ev.rows[0]!.id]);
  await db.query(`insert into musicas (titulo, titulo_normalizado) values ('Teu Reino', 'teu reino')`);
  const c = await db.query<{ id: string }>(
    `insert into cultos (data, nome) values ('2026-11-29','Culto da noite'), ('2026-12-02','Quarta-feira') returning id`,
  );
  [culto, cultoSemMim] = c.rows.map((r) => r.id) as [string, string];
  for (const m of [membro, outro, esperando, pausado]) {
    await db.query(`insert into escala_atribuicoes (culto_id, funcao, membro_id) values ($1, 'Violão', $2)`, [culto, m]);
  }
  await db.query(`insert into presencas (membro_id, culto_id, status, observacao) values ($1, $2, 'nao_vou', 'consulta médica')`, [outro, culto]);
  await db.query(`insert into favoritos (membro_id, ref) values ($1, 'cc:417')`, [outro]);
});

describe('quem não é membro aprovado', () => {
  it('visitante sem login não alcança nenhuma tabela nem função', async () => {
    for (const t of TODAS) expect(await nega(null, `select * from ${t}`)).toMatch(/permission denied/);
    for (const f of [`salvar_meu_cadastro('Ana', '84900001234', '2000-01-01', '{Tenor}', '{}', '{}')`, `decidir_cadastro('${esperando}', 'aprovado')`,
      `apagar_cadastro('${recusado}')`, `como_entra('${membro}')`, `publicar_setlist('${rascunho}')`]) {
      expect(await nega(null, `select ${f}`)).toMatch(/permission denied/);
    }
  });

  it('esperando, recusado e pausado leem só o próprio cadastro', async () => {
    for (const quem of [esperando, recusado, pausado]) {
      expect(await ids(quem, 'select id from membros')).toEqual([quem]);
      expect(await ids(quem, 'select membro_id id from membros_contato')).toEqual([quem]);
      for (const t of ['musicas', 'setlists', 'setlist_eventos', 'setlist_itens', 'cultos', 'escala_atribuicoes', 'presencas', 'favoritos', 'cadastro_decisoes']) {
        expect(await conta(quem, `select * from ${t}`), `${t}`).toBe(0);
      }
    }
  });

  it('não respondem presença, não favoritam e não mudam o cadastro por fora', async () => {
    for (const quem of [esperando, pausado]) {
      await nega(quem, `insert into presencas (membro_id, culto_id, status) values ($1, $2, 'vou')`, [quem, culto]);
      await nega(quem, `insert into favoritos (membro_id, ref) values ($1, 'cc:1')`, [quem]);
      expect(await conta(quem, `update membros set nome = 'Outro' where id = $1`, [quem])).toBe(0);
      expect(await conta(quem, `update membros_contato set whatsapp = '84911112222' where membro_id = $1`, [quem])).toBe(0);
    }
  });
});

describe('dados pessoais', () => {
  it('membro vê os aprovados com dia e mês do aniversário, sem contato nem ano', async () => {
    expect(await ids(membro, 'select id from membros')).toEqual([principal, admSetlist, admEscala, admMembros, admSemArea, membro, outro].sort());
    const r = await como(db, membro, (tx) => tx.query<{ aniversario: string }>('select aniversario from membros where id = $1', [outro]));
    expect(r.rows[0]).toEqual({ aniversario: '03-14' });
    expect(await ids(membro, 'select membro_id id from membros_contato')).toEqual([membro]);
  });

  it('contato aberto só ao ADM principal e a quem cuida dos membros', async () => {
    expect(await conta(principal, 'select * from membros_contato')).toBe(10);
    expect(await ids(admMembros, 'select membro_id id from membros_contato')).not.toContain(esperando);
    expect(await ids(admMembros, 'select membro_id id from membros_contato')).toContain(pausado);
    for (const quem of [admSetlist, admEscala, admSemArea]) expect(await ids(quem, 'select membro_id id from membros_contato')).toEqual([quem]);
  });

  it('ninguém escreve e-mail nem aniversário; os dois vêm da origem', async () => {
    await nega(membro, `update membros_contato set email = 'x@x.com' where membro_id = $1`, [membro]);
    await nega(principal, `update membros set aniversario = '01-01' where id = $1`, [membro]);
    const r = await como(db, membro, async (tx) => {
      await tx.query(`update membros_contato set nascimento = '1990-12-25' where membro_id = $1`, [membro]);
      return tx.query<{ aniversario: string }>('select aniversario from membros where id = $1', [membro]);
    });
    expect(r.rows[0]!.aniversario).toBe('12-25');
  });

  it('trocar o e-mail de login atualiza o contato', async () => {
    await db.query(`update auth.users set email = 'novo@teste.local' where id = $1`, [outro]);
    const r = await db.query<{ email: string }>('select email from membros_contato where membro_id = $1', [outro]);
    expect(r.rows[0]!.email).toBe('novo@teste.local');
  });

  it('cada um edita a si mesmo; quem cuida dos membros edita os outros, menos o principal', async () => {
    const nome = `update membros set nome = 'Nome Novo' where id = $1`, zap = `update membros_contato set whatsapp = '84911112222' where membro_id = $1`;
    for (const sql of [nome, zap]) {
      expect(await conta(membro, sql, [membro])).toBe(1);
      expect(await conta(membro, sql, [outro])).toBe(0);
      expect(await conta(admEscala, sql, [outro])).toBe(0);
      expect(await conta(admMembros, sql, [outro])).toBe(1);
      expect(await conta(admMembros, sql, [principal])).toBe(0);
      expect(await conta(principal, sql, [outro])).toBe(1);
    }
  });
});

describe('papéis', () => {
  it('ninguém muda papel ou situação por fora, nem o principal', async () => {
    for (const quem of [membro, admMembros, principal]) {
      expect(await nega(quem, `update membros set papel = 'principal' where id = $1`, [quem])).toMatch(/permission denied/);
      expect(await nega(quem, `update membros set situacao = 'aprovado' where id = $1`, [quem])).toMatch(/permission denied/);
      await nega(quem, `delete from membros where id = $1`, [outro]);
      await nega(quem, `insert into membros (id, nome) values (gen_random_uuid(), 'Fantasma')`);
    }
  });

  it('o último ADM principal não pode sair nem ser rebaixado, nem direto no banco', async () => {
    for (const sql of [`update membros set papel = 'membro' where id = $1`, `update membros set situacao = 'pausado' where id = $1`, `delete from auth.users where id = $1`]) {
      expect(await recusa(db.query(sql, [principal]))).toMatch(/ao menos um ADM principal/);
    }
    await db.transaction(async (tx) => {
      await tx.query(`update membros set papel = 'principal' where id = $1`, [outro]);
      expect((await tx.query(`update membros set papel = 'membro' where id = $1`, [principal])).affectedRows).toBe(1);
      await tx.rollback();
    });
  });

  it('só o principal libera áreas; as liberadas valem só elas', async () => {
    await nega(admSetlist, `insert into permissoes_secao values ($1, 'escala')`, [admSetlist]);
    await nega(membro, `insert into permissoes_secao values ($1, 'membros')`, [membro]);
    expect(await conta(principal, `insert into permissoes_secao values ($1, 'avisos')`, [admSemArea])).toBe(1);
    await nega(principal, `insert into permissoes_secao values ($1, 'financeiro')`, [admSemArea]);
    const r = await como(db, admEscala, (tx) => tx.query(`select privado.tem_secao('escala') a, privado.tem_secao('setlist') b`));
    expect(r.rows[0]).toEqual({ a: true, b: false });
    expect(await ids(admSetlist, 'select membro_id id from permissoes_secao')).toEqual([admSetlist]);
  });
});

describe('cadastro e aprovação', () => {
  it('conta nova entra esperando, como membro, com contato e aniversário', async () => {
    const id = crypto.randomUUID();
    await db.query(`insert into auth.users (id, email) values ($1, 'julia@teste.local')`, [id]);
    const r = await como(db, id, async (tx) => {
      await tx.query(CADASTRO, ['Júlia Farias']);
      return tx.query('select papel, situacao, aniversario, whatsapp, email from membros m join membros_contato c on c.membro_id = m.id');
    });
    expect(r.rows).toEqual([{ papel: 'membro', situacao: 'esperando', aniversario: '08-22', whatsapp: '84900001234', email: 'julia@teste.local' }]);
  });

  it('confere os dados obrigatórios', async () => {
    const salvar = (args: string) => nega(esperando, `select salvar_meu_cadastro(${args})`);
    expect(await salvar(`'Rafael', '9000', '2001-08-22', '{Tenor}', '{}', '{}'`)).toMatch(/WhatsApp/);
    expect(await salvar(`'Rafael', '84900001234', '2090-01-01', '{Tenor}', '{}', '{}'`)).toMatch(/nascimento/);
    expect(await salvar(`'Rafael', '84900001234', '2001-08-22', '{}', '{}', '{}'`)).toMatch(/função/);
    await salvar(`' ', '84900001234', '2001-08-22', '{Tenor}', '{}', '{}'`);
  });

  it('reenvio do recusado volta a esperar; aprovado continua aprovado; pausado não passa', async () => {
    const salvar = async (id: string) => (await como(db, id, (tx) => tx.query<{ s: string }>(CADASTRO, ['Nome Certo']))).rows[0]!.s;
    expect(await salvar(recusado)).toBe('esperando');
    expect(await salvar(esperando)).toBe('esperando');
    expect(await salvar(membro)).toBe('aprovado');
    expect(await nega(pausado, CADASTRO, ['Nome Certo'])).toMatch(/pausado/);
  });

  it('só o principal decide, e a decisão fica registrada', async () => {
    for (const quem of [membro, admMembros, esperando]) {
      expect(await nega(quem, `select decidir_cadastro($1, 'aprovado')`, [esperando])).toMatch(/Só o ADM principal/);
    }
    const r = await como(db, principal, async (tx) => {
      await tx.query(`select decidir_cadastro($1, 'recusado')`, [esperando]);
      await tx.query(`select decidir_cadastro($1, 'aprovado')`, [esperando]);
      return tx.query('select situacao, decidido_por from cadastro_decisoes where membro_id = $1 order by id', [esperando]);
    });
    expect(r.rows).toEqual([{ situacao: 'recusado', decidido_por: principal }, { situacao: 'aprovado', decidido_por: principal }]);
  });

  it('desfazer vale logo depois de aprovar; membro antigo não volta para a espera', async () => {
    expect(
      await conta(principal, `select decidir_cadastro($1, 'aprovado')`, [esperando]).then(() =>
        como(db, principal, async (tx) => {
          await tx.query(`select decidir_cadastro($1, 'aprovado')`, [esperando]);
          await tx.query(`select decidir_cadastro($1, 'esperando')`, [esperando]);
          return (await tx.query<{ situacao: string }>('select situacao from membros where id = $1', [esperando])).rows[0]!.situacao;
        }),
      ),
    ).toBe('esperando');
    expect(await nega(principal, `select decidir_cadastro($1, 'recusado')`, [membro])).toMatch(/já é membro/);
    expect(await nega(principal, `select decidir_cadastro($1, 'aprovado')`, [pausado])).toMatch(/já é membro/);
  });

  it('apagar leva o login junto, só de recusado e só pelo principal', async () => {
    await nega(admMembros, 'select apagar_cadastro($1)', [recusado]);
    expect(await nega(principal, 'select apagar_cadastro($1)', [membro])).toMatch(/recusado/);
    await db.transaction(async (tx) => {
      await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [principal]);
      await tx.exec('set local role authenticated');
      await tx.query('select apagar_cadastro($1)', [recusado]);
      await tx.exec('reset role');
      expect((await tx.query('select 1 from auth.users where id = $1', [recusado])).rows).toHaveLength(0);
      expect((await tx.query('select 1 from membros_contato where membro_id = $1', [recusado])).rows).toHaveLength(0);
      await tx.rollback();
    });
  });

  it('só o principal vê como a pessoa entra e quem ajudou; ninguém forja o registro', async () => {
    await db.query(`insert into auth.identities (user_id, provider) values ($1, 'google')`, [membro]);
    const r = await como(db, principal, (tx) => tx.query('select provedores from como_entra($1)', [membro]));
    expect(r.rows).toEqual([{ provedores: ['google'] }]);
    await nega(admMembros, 'select * from como_entra($1)', [membro]);
    await nega(principal, `insert into ajudas_entrada (membro_id, tipo) values ($1, 'link')`, [membro]);
  });
});

describe('setlist e repertório', () => {
  it('membro vê o publicado, não o rascunho; quem cuida do setlist vê os dois', async () => {
    expect(await ids(membro, 'select id from setlists')).toEqual([publicado]);
    expect(await conta(membro, 'select * from setlist_eventos')).toBe(1);
    expect(await conta(admSetlist, 'select * from setlists')).toBe(2);
    expect(await conta(admEscala, 'select * from setlists')).toBe(1);
  });

  it('só escreve quem cuida da área', async () => {
    const criar = `insert into setlists (inicio, fim) values ('2027-01-01','2027-01-03')`;
    for (const quem of [membro, admEscala, admSemArea, pausado]) await nega(quem, criar);
    expect(await conta(admSetlist, criar)).toBe(1);
    expect(await conta(membro, `update setlists set tema = 'x'`)).toBe(0);
    expect(await conta(membro, 'delete from setlist_itens')).toBe(0);
    await nega(admSetlist, `insert into musicas (titulo, titulo_normalizado) values ('X', 'x')`);
    await nega(membro, `insert into cultos (data, nome) values ('2027-01-01', 'X')`);
  });

  it('publicar exige permissão e ao menos uma música', async () => {
    expect(await nega(membro, 'select publicar_setlist($1)', [rascunho])).toMatch(/Sem permissão/);
    expect(await nega(admSetlist, 'select publicar_setlist($1)', [rascunho])).toMatch(/ao menos uma música/);
  });

  it('item é música OU hino, nunca os dois nem nenhum', async () => {
    await recusa(db.query(`insert into setlist_itens (evento_id) select id from setlist_eventos limit 1`));
  });
});

describe('escala, presença e favoritos', () => {
  const responder = `insert into presencas (membro_id, culto_id, status) values ($1, $2, 'vou')`;

  it('resposta e recado: só a própria pessoa e quem cuida da escala leem', async () => {
    expect(await conta(outro, 'select * from presencas')).toBe(1);
    expect(await conta(admEscala, 'select * from presencas')).toBe(1);
    for (const quem of [membro, admSetlist, admMembros]) expect(await conta(quem, 'select * from presencas')).toBe(0);
  });

  it('só responde quem está escalado, e só por si', async () => {
    expect(await conta(membro, responder, [membro, culto])).toBe(1);
    await nega(membro, responder, [membro, cultoSemMim]);
    await nega(membro, responder, [outro, culto]);
    await nega(outro, `update presencas set culto_id = $1`, [cultoSemMim]);
    expect(await conta(outro, `${responder} on conflict (membro_id, culto_id) do update set status = excluded.status`, [outro, culto])).toBe(1);
  });

  it('quem sai do ministério continua com o nome na escala', async () => {
    await db.transaction(async (tx) => {
      await tx.query('delete from auth.users where id = $1', [outro]);
      const r = await tx.query(`select membro_id, nome from escala_atribuicoes where nome = 'Felipe Araújo'`);
      expect(r.rows).toEqual([{ membro_id: null, nome: 'Felipe Araújo' }]);
      await tx.rollback();
    });
  });

  it('favoritos são só do próprio membro', async () => {
    expect(await conta(membro, 'select * from favoritos')).toBe(0);
    expect(await conta(membro, `insert into favoritos (membro_id, ref) values ($1, 'harpa:1')`, [membro])).toBe(1);
    await nega(membro, `insert into favoritos (membro_id, ref) values ($1, 'harpa:1')`, [outro]);
    await nega(membro, `insert into favoritos (membro_id, ref) values ($1, 'qualquer coisa')`, [membro]);
  });
});

describe('fotos', () => {
  const enviar = `insert into storage.objects (bucket_id, name) values ('fotos', $1)`;
  it('membro aprovado grava só na própria pasta; quem não é aprovado não grava nem vê', async () => {
    expect(await conta(membro, enviar, [`${membro}/foto.webp`])).toBe(1);
    await nega(membro, enviar, [`${outro}/foto.webp`]);
    await nega(membro, enviar, ['solta.webp']);
    await nega(esperando, enviar, [`${esperando}/foto.webp`]);
    await db.query(enviar, [`${outro}/foto.webp`]);
    expect(await conta(membro, 'select * from storage.objects')).toBe(1);
    expect(await conta(pausado, 'select * from storage.objects')).toBe(0);
    expect(await conta(null, 'select * from storage.objects')).toBe(0);
  });
});

it('toda tabela tem regra de acesso ligada', async () => {
  const r = await db.query<{ t: string }>(`select relname t from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and relrowsecurity`);
  expect(r.rows.map((x) => x.t).sort()).toEqual([...TODAS].sort());
});
