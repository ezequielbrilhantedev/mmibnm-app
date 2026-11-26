-- MM IBNM 2.0 · esquema base do MVP
-- Membros e permissões, repertório, setlist, ao vivo, escala, presença e favoritos.
-- Regra geral: só membro APROVADO lê conteúdo interno; escrita depende da SEÇÃO liberada.

-- ---------------------------------------------------------------------------
-- Membros e papéis
-- ---------------------------------------------------------------------------
create type public.papel_membro as enum ('membro', 'adm', 'principal');

create table public.membros (
  id            uuid primary key references auth.users (id) on delete cascade,
  nome          text not null check (length(trim(nome)) between 2 and 80),
  foto_url      text,
  whatsapp      text,
  nascimento    date,
  vocais        text[] not null default '{}',
  instrumentos  text[] not null default '{}',
  papel         public.papel_membro not null default 'membro',
  aprovado      boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table public.permissoes_secao (
  membro_id  uuid not null references public.membros (id) on delete cascade,
  secao      text not null check (secao in (
    'playlist', 'musicas', 'hinos', 'importar', 'escala', 'avisos',
    'academia', 'ensaios', 'membros', 'financeiro', 'inventario')),
  primary key (membro_id, secao)
);

create or replace function public.is_principal() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from membros where id = auth.uid() and papel = 'principal' and aprovado);
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from membros where id = auth.uid() and papel in ('adm', 'principal') and aprovado);
$$;

create or replace function public.eh_aprovado() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from membros where id = auth.uid() and aprovado);
$$;

-- ADM principal tem todas as seções; ADM secundário só as liberadas.
create or replace function public.tem_secao(p_secao text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_principal() or exists (
    select 1 from membros m join permissoes_secao p on p.membro_id = m.id
    where m.id = auth.uid() and m.papel = 'adm' and m.aprovado and p.secao = p_secao);
$$;

-- Ninguém muda o próprio papel nem se aprova; só o ADM principal.
-- Sem usuário logado (SQL Editor / service role) a regra não se aplica: é assim que
-- o primeiro ADM principal é criado, por seed, e não por "primeiro cadastro vira ADM".
create or replace function public.protege_papel() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then
    return new;
  end if;
  if tg_op = 'INSERT' then
    if not public.is_principal() then
      new.papel := 'membro';
      new.aprovado := false;
    end if;
  elsif (new.papel is distinct from old.papel or new.aprovado is distinct from old.aprovado)
        and not public.is_principal() then
    raise exception 'Somente o ADM principal muda papel ou aprovação' using errcode = '42501';
  end if;
  return new;
end $$;

create trigger trg_membros_protege_papel before insert or update on public.membros
  for each row execute function public.protege_papel();

-- ---------------------------------------------------------------------------
-- updated_at automático (base do sync incremental)
-- ---------------------------------------------------------------------------
create or replace function public.tocar_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at := now(); return new; end $$;

create trigger trg_membros_upd before update on public.membros
  for each row execute function public.tocar_updated_at();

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
  for each row execute function public.tocar_updated_at();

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
  for each row execute function public.tocar_updated_at();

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

-- Publicar é tudo ou nada: só setlist com ao menos um evento com itens.
create or replace function public.publicar_setlist(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.tem_secao('playlist') then
    raise exception 'Sem permissão para publicar setlist' using errcode = '42501';
  end if;
  if not exists (
    select 1 from setlist_eventos e join setlist_itens i on i.evento_id = e.id where e.setlist_id = p_id) then
    raise exception 'O setlist precisa ter ao menos uma música' using errcode = '22023';
  end if;
  update setlists set status = 'publicado', publicado_em = now() where id = p_id;
end $$;

-- ---------------------------------------------------------------------------
-- Ao vivo: uma linha só; o líder conduz e todos acompanham via Realtime
-- ---------------------------------------------------------------------------
create table public.ao_vivo (
  id             int primary key default 1 check (id = 1),
  ativo          boolean not null default false,
  setlist_id     uuid references public.setlists (id) on delete set null,
  evento_id      uuid references public.setlist_eventos (id) on delete set null,
  musica_id      uuid references public.musicas (id) on delete set null,
  hinario        text,
  hino_numero    int,
  conduzido_por  uuid references public.membros (id) on delete set null,
  desde          timestamptz,
  updated_at     timestamptz not null default now()
);
insert into public.ao_vivo (id) values (1);
create trigger trg_ao_vivo_upd before update on public.ao_vivo
  for each row execute function public.tocar_updated_at();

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
  nome_livre  text,   -- nome da planilha que ainda não foi ligado a um membro
  check (membro_id is not null or nome_livre is not null)
);
create index on public.escala_atribuicoes (culto_id);
create index on public.escala_atribuicoes (membro_id);

create table public.presencas (
  membro_id   uuid not null references public.membros (id) on delete cascade,
  culto_id    uuid not null references public.cultos (id) on delete cascade,
  status      text not null check (status in ('vou', 'nao_vou')),
  observacao  text not null default '' check (length(observacao) <= 280),
  updated_at  timestamptz not null default now(),
  primary key (membro_id, culto_id)
);
create trigger trg_presencas_upd before update on public.presencas
  for each row execute function public.tocar_updated_at();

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
-- RLS
-- ---------------------------------------------------------------------------
alter table public.membros            enable row level security;
alter table public.permissoes_secao   enable row level security;
alter table public.musicas            enable row level security;
alter table public.setlists           enable row level security;
alter table public.setlist_eventos    enable row level security;
alter table public.setlist_itens      enable row level security;
alter table public.ao_vivo            enable row level security;
alter table public.cultos             enable row level security;
alter table public.escala_atribuicoes enable row level security;
alter table public.presencas          enable row level security;
alter table public.favoritos          enable row level security;

-- membros: aprovado vê todos; qualquer um vê a si mesmo (para a tela "aguardando aprovação")
create policy membros_ler on public.membros for select to authenticated
  using (public.eh_aprovado() or id = auth.uid());
create policy membros_criar_proprio on public.membros for insert to authenticated
  with check (id = auth.uid());
create policy membros_editar on public.membros for update to authenticated
  using (id = auth.uid() or public.tem_secao('membros'))
  with check (id = auth.uid() or public.tem_secao('membros'));
create policy membros_excluir on public.membros for delete to authenticated
  using (public.is_principal() and id <> auth.uid());

create policy permissoes_ler on public.permissoes_secao for select to authenticated
  using (public.eh_aprovado());
create policy permissoes_escrever on public.permissoes_secao for all to authenticated
  using (public.is_principal()) with check (public.is_principal());

create policy musicas_ler on public.musicas for select to authenticated using (public.eh_aprovado());
create policy musicas_escrever on public.musicas for all to authenticated
  using (public.tem_secao('musicas')) with check (public.tem_secao('musicas'));

-- setlist: membro só vê publicado; quem tem a seção vê rascunhos e escreve
create policy setlists_ler on public.setlists for select to authenticated
  using (public.eh_aprovado() and (status = 'publicado' or public.tem_secao('playlist')));
create policy setlists_escrever on public.setlists for all to authenticated
  using (public.tem_secao('playlist')) with check (public.tem_secao('playlist'));

create policy eventos_ler on public.setlist_eventos for select to authenticated
  using (exists (select 1 from public.setlists s where s.id = setlist_id));
create policy eventos_escrever on public.setlist_eventos for all to authenticated
  using (public.tem_secao('playlist')) with check (public.tem_secao('playlist'));

create policy itens_ler on public.setlist_itens for select to authenticated
  using (exists (select 1 from public.setlist_eventos e where e.id = evento_id));
create policy itens_escrever on public.setlist_itens for all to authenticated
  using (public.tem_secao('playlist')) with check (public.tem_secao('playlist'));

create policy ao_vivo_ler on public.ao_vivo for select to authenticated using (public.eh_aprovado());
create policy ao_vivo_conduzir on public.ao_vivo for update to authenticated
  using (public.tem_secao('hinos') or public.tem_secao('playlist'))
  with check (public.tem_secao('hinos') or public.tem_secao('playlist'));

create policy cultos_ler on public.cultos for select to authenticated using (public.eh_aprovado());
create policy cultos_escrever on public.cultos for all to authenticated
  using (public.tem_secao('escala')) with check (public.tem_secao('escala'));

create policy escala_ler on public.escala_atribuicoes for select to authenticated using (public.eh_aprovado());
create policy escala_escrever on public.escala_atribuicoes for all to authenticated
  using (public.tem_secao('escala')) with check (public.tem_secao('escala'));

create policy presencas_ler on public.presencas for select to authenticated using (public.eh_aprovado());
create policy presencas_propria_criar on public.presencas for insert to authenticated
  with check (membro_id = auth.uid() and public.eh_aprovado());
create policy presencas_propria_editar on public.presencas for update to authenticated
  using (membro_id = auth.uid()) with check (membro_id = auth.uid());
create policy presencas_excluir on public.presencas for delete to authenticated
  using (membro_id = auth.uid() or public.tem_secao('escala'));

create policy favoritos_proprios on public.favoritos for all to authenticated
  using (membro_id = auth.uid()) with check (membro_id = auth.uid());

revoke all on function public.publicar_setlist(uuid) from public, anon;
grant execute on function public.publicar_setlist(uuid) to authenticated;

-- Realtime (só existe no Supabase)
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.ao_vivo, public.setlists, public.presencas;
  end if;
end $$;
