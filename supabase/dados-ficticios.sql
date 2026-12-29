-- Dados fictícios para o projeto de TESTES. Nunca rodar na produção: a trava abaixo impede.
-- Pode rodar de novo quando quiser: as pessoas ficam e a semana é refeita a partir de hoje.
-- As contas nascem sem senha, então ninguém entra com elas até alguém definir uma.
do $$
declare
  hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  seg  date := hoje - (extract(isodow from hoje)::int - 1);
  p record;
  s uuid; e uuid; c uuid; m1 uuid; m2 uuid; m3 uuid;
  u constant text := '00000000-0000-4000-8000-0000000000';
begin
  if exists (select 1 from auth.users where email is null or email not like '%@example.com') then
    raise exception 'Há contas de verdade neste banco. Os dados fictícios são só para o projeto de testes.';
  end if;

  for p in select * from (values
    ('01', 'Bruno Lima',     'bruno',    'principal', 'aprovado',  array['Tenor'],     array['Teclado'],     '{}'::text[], date '1988-07-02', '{}'::text[]),
    ('02', 'Ana Souza',      'ana',      'membro',    'aprovado',  '{}',               array['Violão'],      '{}',         date '1998-03-14', '{}'),
    ('03', 'Carla Mendes',   'carla',    'membro',    'aprovado',  array['Contralto'], '{}',                 '{}',         (hoje - interval '32 years')::date, '{}'),
    ('04', 'Davi Rocha',     'davi',     'adm',       'aprovado',  '{}',               array['Bateria'],     '{}',         date '1995-05-09', array['escala']),
    ('05', 'Elisa Martins',  'elisa',    'adm',       'aprovado',  array['Soprano'],   '{}',                 '{}',         date '1991-11-20', array['setlist', 'musicas']),
    ('06', 'Felipe Araújo',  'felipe',   'membro',    'aprovado',  '{}',               array['Contrabaixo'], '{}',         date '2000-01-30', '{}'),
    ('07', 'Marcos Dias',    'marcos',   'membro',    'aprovado',  '{}',               '{}',                 array['Som'], date '1979-09-17', '{}'),
    ('08', 'Gabriela Nunes', 'gabriela', 'membro',    'pausado',   '{}',               array['Guitarra'],    '{}',         date '1996-04-25', '{}'),
    ('09', 'Rafael Nunes',   'rafael',   'membro',    'esperando', array['Tenor'],     array['Violão'],      '{}',         date '2001-08-22', '{}'),
    ('10', 'Júlia Farias',   'julia',    'membro',    'esperando', array['Soprano'],   '{}',                 '{}',         date '2003-02-11', '{}'),
    ('11', 'Tiago Melo',     'tiago',    'membro',    'recusado',  '{}',               array['Violão'],      '{}',         date '1999-02-11', '{}'),
    ('12', 'Renata Alves',   'renata',   'membro',    'recusado',  array['Contralto'], '{}',                 '{}',         date '1993-10-05', '{}')
  ) as t (n, nome, login, papel, situacao, vocais, instrumentos, tecnica, nascimento, areas)
  loop
    insert into auth.users (instance_id, id, aud, role, email, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change, email_change_token_new)
    values ('00000000-0000-0000-0000-000000000000', (u || p.n)::uuid, 'authenticated', 'authenticated', p.login || '@example.com', now(),
      jsonb_build_object('provider', 'email', 'providers', array['email']), '{}', now(), now(), '', '', '', '')
    on conflict (id) do nothing;
    if not found then continue; end if;

    -- Carla entra com o Google; os outros, com e-mail.
    insert into auth.identities (user_id, provider_id, provider, identity_data, created_at, updated_at)
    values ((u || p.n)::uuid, u || p.n, case when p.n = '03' then 'google' else 'email' end,
      jsonb_build_object('sub', u || p.n, 'email', p.login || '@example.com'), now(), now());
    insert into public.membros (id, nome, papel, situacao, vocais, instrumentos, tecnica)
    values ((u || p.n)::uuid, p.nome, p.papel::public.papel_membro, p.situacao::public.situacao_membro, p.vocais, p.instrumentos, p.tecnica);
    insert into public.membros_contato (membro_id, whatsapp, nascimento) values ((u || p.n)::uuid, '849000012' || p.n, p.nascimento);
    insert into public.permissoes_secao (membro_id, secao) select (u || p.n)::uuid, unnest(p.areas);
    if p.situacao = 'recusado' then
      insert into public.cadastro_decisoes (membro_id, situacao, decidido_por, decidido_em)
      values ((u || p.n)::uuid, 'recusado', (u || '01')::uuid, now() - interval '9 days');
    end if;
  end loop;

  delete from public.setlists;  delete from public.cultos;  delete from public.musicas;

  insert into public.musicas (titulo, titulo_normalizado, artista, tom, colecoes, partes) values
    ('Teu Reino', 'teu reino', 'Min. Cristo Vivo', 'G', '{Adoração}', '[{"tipo":"estrofe","linhas":["[G]Letra de exem[D/F#]plo para a demons[Em]tração,","[C]Venha o teu [G/B]reino em nosso [Am]cora[D]ção."]},{"tipo":"coro","linhas":["[G]Santo, [D]santo, [Em]santo é o Se[C]nhor,","[G]Toda a [D]terra canta o teu [C]lou[D]vor."]}]')
    returning id into m1;
  insert into public.musicas (titulo, titulo_normalizado, artista, tom, colecoes, partes) values
    ('Na Alegria ou na Dor', 'na alegria ou na dor', 'Chagas Sobrinho', 'C', '{Consagração}', '[{"tipo":"estrofe","linhas":["[C]Texto de exem[G/B]plo, só para tes[Am]tar,","[F]Como a cifra [C/E]quebra a linha sem [Dm]sair do lu[G]gar."]},{"tipo":"coro","linhas":["[C]Na ale[C7]gria ou na [F]dor,","[C]Sigo a [G]ti, Se[C]nhor."]}]')
    returning id into m2;
  insert into public.musicas (titulo, titulo_normalizado, artista, tom, colecoes, partes) values
    ('Fiel em Todo Tempo', 'fiel em todo tempo', 'Exemplo', 'D', '{Ceia}', '[{"tipo":"estrofe","linhas":["[D]Fiel em todo [A/C#]tempo, [Bm]letra de exem[G]plo,","[D]Pra mostrar a [A]busca por tre[D]cho."]}]')
    returning id into m3;

  insert into public.setlists (inicio, fim, tema, texto_base, status, publicado_em)
    values (seg + 2, seg + 6, 'Brilhe a vossa luz', 'Mateus 5:16', 'publicado', now()) returning id into s;
  insert into public.setlist_eventos (setlist_id, nome, data, ordem) values (s, 'Quarta-feira', seg + 2, 0) returning id into e;
  insert into public.setlist_itens (evento_id, ordem, hinario, hino_numero, tom) values (e, 0, 'cc', 20, 'D'), (e, 1, 'cc', 132, '');
  insert into public.setlist_itens (evento_id, ordem, musica_id) values (e, 2, m1);
  insert into public.setlist_eventos (setlist_id, nome, data, ordem) values (s, 'EBD', seg + 6, 1) returning id into e;
  insert into public.setlist_itens (evento_id, ordem, musica_id) values (e, 0, m2);
  insert into public.setlist_eventos (setlist_id, nome, data, ordem) values (s, 'Culto da noite', seg + 6, 2) returning id into e;
  insert into public.setlist_itens (evento_id, ordem, hinario, hino_numero, tom) values (e, 0, 'cc', 417, 'D'), (e, 1, 'cc', 434, '');

  insert into public.setlists (inicio, fim, tema, texto_base) values (seg + 9, seg + 13, 'Ceia do Senhor', '1 Coríntios 11:26') returning id into s;
  insert into public.setlist_eventos (setlist_id, nome, data) values (s, 'Culto da noite', seg + 13) returning id into e;
  insert into public.setlist_itens (evento_id, ordem, hinario, hino_numero, tom) values (e, 0, 'harpa', 1, 'A');
  insert into public.setlist_itens (evento_id, ordem, musica_id, tom) values (e, 1, m3, 'D');

  insert into public.cultos (data, nome) values (seg + 2, 'Quarta-feira') returning id into c;
  insert into public.escala_atribuicoes (culto_id, funcao, membro_id)
    select c, f, (u || n)::uuid from (values ('Vocal', '05'), ('Teclado', '01'), ('Bateria', '04')) t (f, n);
  insert into public.cultos (data, nome) values (seg + 6, 'Culto da noite') returning id into c;
  insert into public.escala_atribuicoes (culto_id, funcao, membro_id)
    select c, f, (u || n)::uuid from (values ('Vocal', '01'), ('Back vocal', '03'), ('Violão', '02'), ('Baixo', '06'), ('Bateria', '04')) t (f, n);
  insert into public.escala_atribuicoes (culto_id, funcao, nome) values (c, 'Som', 'Josué (só na planilha)');
  insert into public.presencas (membro_id, culto_id, status, observacao) values
    ((u || '06')::uuid, c, 'vou', ''), ((u || '04')::uuid, c, 'nao_vou', 'Vou viajar neste fim de semana.');
  insert into public.cultos (data, nome) values (seg + 13, 'Culto da noite') returning id into c;
  insert into public.escala_atribuicoes (culto_id, funcao, membro_id)
    select c, f, (u || n)::uuid from (values ('Vocal', '05'), ('Guitarra', '08'), ('Violão', '02'), ('Som', '07')) t (f, n);
end $$;
