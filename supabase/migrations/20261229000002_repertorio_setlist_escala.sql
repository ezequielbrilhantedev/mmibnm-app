-- MM IBNM 2.0 · repertório, setlist, escala, presença e favoritos

-- ---------------------------------------------------------------------------
-- Repertório: músicas do ministério (os hinários vêm como dados estáticos versionados)
-- ---------------------------------------------------------------------------
create table public.musicas (
  id                  uuid primary key default gen_random_uuid(),
  titulo              text not null check (length(trim(titulo)) > 0),
  titulo_normalizado  text not null unique,
  artista             text not null default '',
  tom                 text not null default '',
  partes              jsonb not null default '[]'::jsonb,  -- [{tipo:'estrofe'|'coro', linhas:['[D]Letra…']}]
  youtube             text,
  colecoes            text[] not null default '{}',
  origem              text not null default 'culto' check (origem in ('culto', 'telegram', 'importada')),
  criado_por          uuid references public.membros (id) on delete set null,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create trigger trg_musicas_upd before update on public.musicas
  for each row execute function privado.tocar_updated_at();

-- ---------------------------------------------------------------------------
-- Setlist → eventos → itens (item = música do ministério OU hino de um hinário)
-- ---------------------------------------------------------------------------
create table public.setlists (
  id          uuid primary key default gen_random_uuid(),
  inicio      date not null,
  fim         date not null,
  nome        text not null default '',
  tema        text not null default '',
  texto_base  text not null default '',
  youtube     text,
  status      text not null default 'rascunho' check (status in ('rascunho', 'publicado', 'arquivado')),
  publicado_em timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  check (fim >= inicio)
);
create trigger trg_setlists_upd before update on public.setlists
  for each row execute function privado.tocar_updated_at();

create table public.setlist_eventos (
  id             uuid primary key default gen_random_uuid(),
  setlist_id     uuid not null references public.setlists (id) on delete cascade,
  nome           text not null,
  data           date not null,
  ordem          int not null default 0,
  concluido_em   timestamptz,
  concluido_por  uuid references public.membros (id) on delete set null
);

create table public.setlist_itens (
  id           uuid primary key default gen_random_uuid(),
  evento_id    uuid not null references public.setlist_eventos (id) on delete cascade,
  ordem        int not null default 0,
  musica_id    uuid references public.musicas (id) on delete restrict,
  hinario      text check (hinario in ('cc', 'harpa', 'hcc')),
  hino_numero  int,
  tom          text not null default '',   -- tom do culto ('' = não definido)
  check ((musica_id is not null) <> (hinario is not null and hino_numero is not null))
);

create index on public.setlist_eventos (setlist_id, ordem);
create index on public.setlist_itens (evento_id, ordem);
create index on public.setlist_itens (musica_id);

-- Publicar é tudo ou nada: só setlist com ao menos um evento com itens.
create function public.publicar_setlist(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not privado.tem_secao('setlist') then
    raise exception 'Sem permissão para publicar setlist' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.setlist_eventos e join public.setlist_itens i on i.evento_id = e.id where e.setlist_id = p_id) then
    raise exception 'O setlist precisa ter ao menos uma música' using errcode = '22023';
  end if;
  update public.setlists set status = 'publicado', publicado_em = now() where id = p_id;
end $$;

-- ---------------------------------------------------------------------------
-- Escala e presença (presença por culto)
-- ---------------------------------------------------------------------------
create table public.cultos (
  id    uuid primary key default gen_random_uuid(),
  data  date not null,
  nome  text not null
);

create table public.escala_atribuicoes (
  id          uuid primary key default gen_random_uuid(),
  culto_id    uuid not null references public.cultos (id) on delete cascade,
  funcao      text not null,
  membro_id   uuid references public.membros (id) on delete set null,
  nome        text not null   -- da planilha ou do membro; fica na escala mesmo se a pessoa sair
);
create index on public.escala_atribuicoes (culto_id);
create index on public.escala_atribuicoes (membro_id);

create function privado.nome_na_escala() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.nome is null and new.membro_id is not null then
    new.nome := (select m.nome from public.membros m where m.id = new.membro_id);
  end if;
  return new;
end $$;
create trigger trg_escala_nome before insert or update on public.escala_atribuicoes
  for each row execute function privado.nome_na_escala();

create function privado.estou_no_culto(p_culto uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.escala_atribuicoes where culto_id = p_culto and membro_id = auth.uid());
$$;

create table public.presencas (
  membro_id   uuid not null references public.membros (id) on delete cascade,
  culto_id    uuid not null references public.cultos (id) on delete cascade,
  status      text not null check (status in ('vou', 'nao_vou')),
  observacao  text not null default '' check (length(observacao) <= 280),
  updated_at  timestamptz not null default now(),
  primary key (membro_id, culto_id)
);
create index on public.presencas (culto_id);
create trigger trg_presencas_upd before update on public.presencas
  for each row execute function privado.tocar_updated_at();

-- ---------------------------------------------------------------------------
-- Favoritos (ref: 'cc:417', 'harpa:12', 'm:<uuid>')
-- ---------------------------------------------------------------------------
create table public.favoritos (
  membro_id   uuid not null references public.membros (id) on delete cascade,
  ref         text not null check (ref ~ '^(cc|harpa|hcc):[0-9]+$|^m:[0-9a-f-]{36}$'),
  created_at  timestamptz not null default now(),
  primary key (membro_id, ref)
);

-- ---------------------------------------------------------------------------
-- Acesso
-- ---------------------------------------------------------------------------
alter table public.musicas            enable row level security;
alter table public.setlists           enable row level security;
alter table public.setlist_eventos    enable row level security;
alter table public.setlist_itens      enable row level security;
alter table public.cultos             enable row level security;
alter table public.escala_atribuicoes enable row level security;
alter table public.presencas          enable row level security;
alter table public.favoritos          enable row level security;

grant select, insert, update, delete on public.musicas, public.setlists, public.setlist_eventos,
  public.setlist_itens, public.cultos, public.escala_atribuicoes, public.presencas to authenticated;
grant select, insert, delete on public.favoritos to authenticated;

create policy musicas_ler on public.musicas for select to authenticated using ((select privado.eh_aprovado()));
create policy cultos_ler on public.cultos for select to authenticated using ((select privado.eh_aprovado()));
create policy escala_ler on public.escala_atribuicoes for select to authenticated using ((select privado.eh_aprovado()));

-- setlist: membro só vê publicado; quem cuida do setlist vê rascunhos
create policy setlists_ler on public.setlists for select to authenticated
  using ((status = 'publicado' and (select privado.eh_aprovado())) or (select privado.tem_secao('setlist')));
create policy eventos_ler on public.setlist_eventos for select to authenticated
  using (exists (select 1 from public.setlists s where s.id = setlist_id));
create policy itens_ler on public.setlist_itens for select to authenticated
  using (exists (select 1 from public.setlist_eventos e where e.id = evento_id));

-- Escrever: só quem cuida da área.
do $$ declare r record; begin
  for r in select * from (values
    ('musicas', 'musicas'), ('setlists', 'setlist'), ('setlist_eventos', 'setlist'), ('setlist_itens', 'setlist'),
    ('cultos', 'escala'), ('escala_atribuicoes', 'escala')) as t (tabela, secao)
  loop
    execute format('create policy %I on public.%I for insert to authenticated with check ((select privado.tem_secao(%L)))', r.tabela || '_criar', r.tabela, r.secao);
    execute format('create policy %I on public.%I for update to authenticated using ((select privado.tem_secao(%L))) with check ((select privado.tem_secao(%L)))', r.tabela || '_editar', r.tabela, r.secao, r.secao);
    execute format('create policy %I on public.%I for delete to authenticated using ((select privado.tem_secao(%L)))', r.tabela || '_excluir', r.tabela, r.secao);
  end loop;
end $$;

-- Resposta e recado: só a própria pessoa e quem cuida da escala leem.
-- Só responde quem está escalado naquele culto.
create policy presencas_ler on public.presencas for select to authenticated
  using ((membro_id = (select auth.uid()) and (select privado.eh_aprovado())) or (select privado.tem_secao('escala')));
create policy presencas_criar on public.presencas for insert to authenticated
  with check (membro_id = (select auth.uid()) and (select privado.eh_aprovado()) and privado.estou_no_culto(culto_id));
create policy presencas_editar on public.presencas for update to authenticated
  using (membro_id = (select auth.uid()) and (select privado.eh_aprovado()))
  with check (membro_id = (select auth.uid()) and (select privado.eh_aprovado()) and privado.estou_no_culto(culto_id));
create policy presencas_excluir on public.presencas for delete to authenticated
  using ((membro_id = (select auth.uid()) and (select privado.eh_aprovado())) or (select privado.tem_secao('escala')));

create policy favoritos_ler on public.favoritos for select to authenticated
  using (membro_id = (select auth.uid()) and (select privado.eh_aprovado()));
create policy favoritos_criar on public.favoritos for insert to authenticated
  with check (membro_id = (select auth.uid()) and (select privado.eh_aprovado()));
create policy favoritos_tirar on public.favoritos for delete to authenticated
  using (membro_id = (select auth.uid()) and (select privado.eh_aprovado()));

grant execute on function privado.estou_no_culto(uuid), public.publicar_setlist(uuid) to authenticated;

alter publication supabase_realtime add table public.setlists, public.presencas;
