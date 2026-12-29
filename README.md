# MM IBNM 2.0

App (PWA) do Ministério de Música da IBNM: setlist da semana, leitor de cifra e letra dos hinários e das músicas do ministério e escala com confirmação de presença.

Reconstrução do app antigo, seguindo o spec em [issue #1](https://github.com/ezequielbrilhantedev/mmibnm-app/issues/1) e o [plano da v1](docs/plano-de-implementacao.md). O desenho das telas fica no quadro MM IBNM, no Claude Design: toda tela é aprovada lá antes de virar código.

## Rodar

```bash
npm install
npm run dev        # http://localhost:5173
```

Sem configuração, o app abre em **modo demonstração**: dados de exemplo no próprio aparelho e perfis prontos na tela de entrada (Ana = membro escalada, Bruno = ADM principal, Novo cadastro = aguardando aprovação). As datas acompanham a semana atual.

Cada aba guarda o próprio perfil: dá para abrir o app como Bruno em uma e como Ana em outra e comparar as telas.

## Comandos

| Comando | O que faz |
|---|---|
| `npm test` | Testes do núcleo (cifra, tons, calendário, busca, setlist), das telas, do contraste das cores e das regras do banco (RLS) |
| `npm run test:e2e` | Teste de ponta a ponta no Chrome instalado: entrar, abrir o setlist e ler um hino |
| `npm run lint` / `npm run typecheck` | ESLint e TypeScript |
| `npm run build` | Build de produção em `dist/` |
| `npm run dados` | Regenera `public/data/hinarios/*.json` a partir do app antigo (`../mmibnmapp`) |

## Arquitetura

```
src/core/       Núcleo de domínio em TS puro (sem React, sem Supabase)
  cifra/        Leitura "[Acorde]sílaba", transposição −6..+6, diagramas de violão/piano, texto p/ WhatsApp
  calendario    Fuso de São Paulo, semana seg–dom, semana ISO, datas de planilha
  busca         Sem acento/caixa, A–Z, trecho da letra
  setlist       "Esta semana" / "Próxima" / posição no culto
src/data/       Contrato FonteDeDados + implementações demo e Supabase + hooks (TanStack Query)
src/telas/      Início, Setlist, Leitor (cifra, tom, rolar, fonte, acordes, palco), Repertório, Busca, Escala, Mais, Entrar
src/ui/         Componentes do design system (botão, campo, folha, segmentado, chip, linha de menu, etiqueta, estados…)
supabase/       Migrações SQL (tabelas + RLS + RPC), testes de permissão e dados fictícios do projeto de testes
```

- **Seam do núcleo:** `src/core/**/*.test.ts`. Os hinários reais (581 do Cantor Cristão e 640 da Harpa) servem de fixture: nenhum acorde se perde e todo acorde transpõe e volta igual.
- **Seam do banco:** `supabase/tests/*.test.ts` aplicam as migrações num Postgres em memória (PGlite) com `auth`, `storage` e acessos padrão imitando o Supabase. Os testes conferem o que cada um consegue ler e escrever: visitante, esperando, recusado, pausado, membro, ADM com e sem a área e ADM principal.
- **Hinários** são dados estáticos versionados (`public/data/hinarios`). Cada um é baixado só ao abrir e fica no cache do Service Worker.

## Ligar ao Supabase

1. Crie o projeto e rode `supabase/migrations/*.sql` em ordem (SQL Editor ou `supabase db push`).
2. Crie o primeiro ADM principal pelo SQL Editor:

   ```sql
   insert into membros (id, nome, papel, situacao)
   values ('<id do usuário em auth.users>', 'Seu nome', 'principal', 'aprovado');
   insert into membros_contato (membro_id) values ('<o mesmo id>');
   ```

3. Copie `.env.example` para `.env.local` e preencha `VITE_FONTE_DADOS=supabase`, a URL e a chave **publicável**.
4. Rode o app e confira login, setlist e presença. A implementação Supabase (`src/data/supabase`) segue o mesmo contrato da demonstração, mas ainda não foi exercitada contra um projeto real.

## Publicação

O app é publicado na **Vercel**. Importe o repositório em vercel.com → Add New → Project; o `vercel.json` já define o build (`npm run build` → `dist`). Também já faz as rotas do app (como `/setlist`) abrirem ao recarregar e define o cache do Service Worker e dos assets. Cada push na `main` publica em produção e cada PR ganha uma prévia.

Sem variáveis, o app sobe em modo demonstração. Para ligar o Supabase, defina em **Project Settings → Environment Variables**: `VITE_FONTE_DADOS=supabase`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_CHAVE_PUBLICA` e, se quiser, `VITE_PARTITURAS_CC`.

O workflow `.github/workflows/ci.yml` roda lint, tipos, testes e build a cada push e PR.
