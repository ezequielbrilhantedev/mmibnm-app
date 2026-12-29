# Plano de implementação da v1

Escrito em 29/12/2026, depois da aprovação das 11 etapas de design (167 telas, em claro e escuro) no [quadro MM IBNM](https://claude.ai/artifact/Y8GBrsdcewa1vFHLtbH231). A fase 1 está pronta e publicada; as decisões 1 e 3 da fase 0 estão fechadas.

## Resumo

- São **11 fases**, uma de cada vez. Cada fase termina com algo que você abre e testa antes da próxima.
- **Primeiro o acesso e o banco**, depois as telas. É a parte mais arriscada: o app nunca rodou ligado a um Supabase real.
- **O ministério começa a usar em piloto na fase 8**, com poucas pessoas. A troca do app antigo só acontece na fase 11.
- Das **cinco decisões suas** (fase 0), faltam três. Nenhuma delas trava a fase 2.

| Fase | Entrega | Tamanho | Páginas do quadro |
|---|---|---|---|
| 0 | Decisões e contas | você | – |
| 1 | Base visual e limpeza | M | 1 |
| 2 | Entrar, cadastro, aprovação e perfil, com banco real | G | 6 |
| 3 | Membros e permissões | M | 11 e 4n |
| 4 | Telas do membro no desenho novo | G | 2, 3, 4 e 5 |
| 5 | Músicas, editor de cifra e áudios | G | 9, 3h e 4g |
| 6 | Montar e publicar setlist | M | 8 e 2g |
| 7 | Importar escala e tela do líder | G | 10, 5h e 5i |
| 8 | Migração de teste e piloto | G | – |
| 9 | Avisos | G | 7 |
| 10 | Uso sem internet e acabamento | M | estados "sem internet" |
| 11 | Troca do app antigo | M | – |

Tamanho é comparação entre as fases (M = médio, G = grande), não prazo.

## De onde partimos

**Pronto e testado** (47 testes, lint e tipos passando em 29/12/2026):
- Núcleo: leitura e transposição de cifra, diagramas, calendário de São Paulo, busca, regra de "esta semana" e leitura de datas de planilha.
- Hinários Cantor Cristão e Harpa como arquivos do app.
- Telas do membro na versão anterior do desenho, funcionando em modo demonstração.
- Uma migração de banco com regras de acesso, testada em um Postgres em memória.

**Não existe ainda:** cadastro, recuperação de senha, perfil, avisos, toda a gestão do ADM, fila de alterações sem internet e testes de tela.

**Problemas que o desenho revelou**

| Problema | Onde | Fase |
|---|---|---|
| Qualquer membro aprovado lê presença e recado dos outros | `presencas_ler`, na migração base | 2 |
| Qualquer membro aprovado lê nascimento completo e WhatsApp dos outros | `membros_ler` | 2 |
| O único ADM principal pode se rebaixar e deixar o app sem dono | `protege_papel` | 2 |
| Um membro pode responder presença de culto em que não está | `presencas_propria_criar` | 2 |
| Mudança em setlist publicado aparece na hora para todos | `setlist_itens` | 6 |
| A busca acha pedaço no meio da palavra ("graça" traz "Consagração") | `src/core/busca.ts` | 1 |
| Alguns acordes não têm desenho no violão, como G(5b) e E7/9 | `src/core/cifra/diagramas.ts` | 4 |
| Acordes ainda verdes, texto de apoio claro demais e botão de perigo ilegível no escuro | `src/estilos.css`, `src/ui/Botao.tsx` | 1 |
| Ao vivo ainda está em 12 arquivos, com 116 ocorrências | `src`, `supabase`, `README.md` | 1 |

## Como vamos trabalhar

1. Uma fase por vez, em uma branch própria, com um ou mais PRs pequenos.
2. Cada PR traz testes. Regra de acesso é testada para cada papel: anônimo, esperando aprovação, membro, ADM com e sem a área e ADM principal.
3. Toda tela é comparada com o quadro em claro, escuro e 360 px. Tela que falta é desenhada e aprovada antes.
4. Você testa e aprova a fase antes de eu começar a seguinte.
5. O modo demonstração continua funcionando, para você ver as telas sem depender do banco.
6. O menu só mostra o que já funciona. Nada de "em breve".

**O repositório é público.** Planilhas, cópias do banco, nomes, telefones e chaves nunca entram nele.

---

## Fase 0 · Decisões e contas (com você)

| # | Decisão | Situação |
|---|---|---|
| 1 | Onde fica o banco novo | **Decidido em 29/12/2026:** Supabase gratuito, em uma conta nova e separada, com o banco do zero. Continua gratuito depois da troca do app antigo. Detalhes abaixo. |
| 2 | Dados do banco antigo | **Caminho escolhido:** os dados entram no banco novo por exportação (CSV ou convite de Developer), sem reaproveitar o banco antigo. **Falta** combinar com o criador dele. |
| 3 | Serviço de envio de e-mail | **Decidido em 29/12/2026:** Gmail do ministério, com senha de app. Detalhes abaixo. |
| 4 | Letras e partituras | **Pendente.** Confirmar com a liderança a situação dos direitos. O repositório público já contém os textos dos dois hinários; se houver dúvida, ele deve virar privado. |
| 5 | Fora da v1 | **Pendente.** Confirmar que o importador do Telegram e o desktop ficam para depois do piloto. |

A decisão 2 trava a fase 8.

### Dados do banco antigo: por que não reaproveitar o banco

- `musicas`, `presencas` e `favoritos` existem nos dois, com formatos diferentes, e o app antigo continua no ar para financeiro e inventário.
- A exportação precisa trazer também os usuários (`auth.users` e `auth.identities`), para ninguém se cadastrar de novo. Fotos, áudios e partituras vêm à parte.
- São duas exportações: uma para o teste da fase 8 e outra no dia da troca (fase 11). Os arquivos ficam em pasta restrita, nunca no repositório.

### Banco gratuito: o que muda no plano

- **Os dois projetos foram criados em 29/12/2026, em São Paulo:** `mmibnm-app` (produção) e `mmibnm-testes` (homologação). Tudo é testado no segundo antes de ir para o primeiro.
- **Dois projetos, que é o máximo gratuito por dono:** um de produção e um de homologação. Não sobra vaga para um terceiro.
- **Pausa:** o projeto pode ser pausado depois de 7 dias com pouco uso. Uma consulta diária automática reduz esse risco, mas o Supabase não garante. Entra na fase 2.
- **Cópia de segurança:** o plano gratuito não tem. Uma cópia semanal automática, criptografada e guardada em lugar privado, precisa existir **antes do piloto** (fase 8). Ela nunca passa pelo repositório nem pelos arquivos do GitHub Actions, porque o repositório é público.
- **Espaço:** 1 GB de arquivos no total, somando os dois projetos, com 50 MB por arquivo e 10 GB de tráfego por mês. Pela minha conta, cabem uns 250 áudios de 4 minutos em qualidade comum (128 kbps). Passar do limite por muito tempo pode **bloquear o app inteiro**, então a fase 5 reduz os áudios antes do envio e mostra ao ADM quanto espaço já foi usado.
- **Se apertar:** o projeto pode ser transferido para uma organização Pro sem refazer o banco. Na sua organização atual, isso custa US$ 10 por mês.

### Gmail do ministério: o que muda no plano

- A conta é do ministério, não pessoal, com verificação em duas etapas ligada. Pelo menos duas pessoas precisam conseguir recuperar o acesso.
- **A senha de app é digitada por você** direto no painel do Supabase. Ela não vai para o código, para a conversa nem para o repositório.
- O Supabase começa com limite de 30 e-mails por hora. Isso atende o ministério, mas o convite no dia da troca (fase 11) precisa ser feito em grupos.
- O Google pode bloquear o envio se estranhar o uso. Proponho que o ADM principal também possa ajudar quem não recebeu o e-mail; desenho isso no início da fase 2 para você aprovar. Trocar de serviço depois exige só mudar a configuração.

## Fase 1 · Base visual e limpeza

**Situação:** feita e aprovada em 29/12/2026.

**Entrega:** o app atual com as cores e os componentes aprovados, sem o Ao vivo.

- Cores do quadro: acordes em laranja (#A8350A no claro, #FF9D6B no escuro), dourado só para "você", textos de apoio com 14 px ou mais e contraste corrigido.
- Componentes que se repetem nas telas: botão, campo, folha, segmentado, interruptor, chip, linha de menu, faixa, estado vazio, carregando e aviso com "Desfazer".
- Remoção do Ao vivo das telas, dos dados, do banco e do README.
- Busca pelo começo da palavra.
- Primeiros testes de tela e um teste de ponta a ponta: entrar, abrir o setlist e ler um hino.
- Publicação conferida: o projeto está na Vercel, no ar a partir da `main`.
- O sino e os itens "em breve" saíram dos menus. O sino volta com os avisos, na fase 9.

**Pronto quando:** as telas atuais usam só os componentes novos e uma busca por "ao vivo" não acha nada no código.
**Issues:** #3 (o que falta) e #24 (fechar).

## Fase 2 · Entrar, cadastro, aprovação e perfil

**Entrega:** uma pessoa se cadastra no celular, você aprova e ela entra, com banco real.

- **Banco:** a situação do membro passa a ser *esperando, aprovado, recusado* ou *pausado*. Contato e nascimento vão para uma tabela à parte, porque a regra de acesso do Postgres vale por linha, não por coluna; os outros membros recebem só o dia e o mês. As quatro falhas de acesso da tabela acima são corrigidas.
- **Telas:** 6a a 6y. A aba Mais do ADM mostra só o que já funciona.
- **Contas:** e-mail com senha, Google, recuperação de senha e foto reduzida antes do envio.
- **Ambientes:** banco de homologação para testes e banco de produção separados, os dois gratuitos, com a consulta diária que reduz o risco de pausa.
- **E-mail:** Gmail do ministério ligado ao Supabase, com os textos em português e um teste de entrega em Gmail, Outlook e iCloud.
- A migração base nunca tinha rodado em um projeto real, então foi reescrita em vez de receber correções por cima.

**Pronto quando:** cadastro, recusa, reenvio, aprovação, troca de senha e saída funcionam em um Android e em um iPhone, e os testes provam que ninguém lê o contato de outro membro.
**Depende de:** meu acesso ao projeto novo no Supabase e o Gmail do ministério. **Issues:** #6 e #9.

## Fase 3 · Membros e permissões

**Entrega:** você define quem cuida de quê, sem mexer em código.

- Lista, filtros, ficha, edição e exportação de planilha com escolha dos dados.
- Áreas da v1: Setlist, Músicas e hinos, Escala, Avisos e Membros.
- Dividir ou passar o papel de ADM principal, sempre sobrando um.
- Pausar o acesso e excluir de vez. A exclusão roda no servidor e apaga também o login.
- Busca de pessoas pelo ADM (4n) e "Ver como membro".

**Pronto quando:** um ADM só com Escala não vê nem consegue alterar as outras áreas, na tela e direto no banco.
**Issues:** #7 e #30.

## Fase 4 · Telas do membro

**Entrega:** Início, Setlist, Leitor, Repertório, Busca e Escala como no quadro, com dados reais.

- **Início e Setlist** (página 2) e **Leitor** (página 3): anterior e próxima embaixo, modo palco sempre escuro e partitura.
- **Repertório e Busca** (página 4): uma busca só, favoritos em tela própria, índice lateral e filtros.
- **Escala** (página 5): próximo culto aberto, tabela, resposta por culto e "Vou em todos".
- O que já foi aberto continua visível sem internet. A fila de respostas vem na fase 10.

**Atenção:** o endereço dos PDFs do Cantor Cristão ainda precisa ser localizado. Sem ele, o botão Partitura não aparece.
**Pronto quando:** cada tela bate com o quadro e o fluxo setlist → leitor → próxima música funciona no celular.
**Issues:** #12, #13, #15, #19, #27 e #29.

## Fase 5 · Músicas, editor de cifra e áudios

**Entrega:** o ADM cadastra uma música colando a cifra e corrige acordes tocando na palavra.

- **Núcleo, com testes primeiro:** ler cifra com acordes em cima da letra, separar estrofe e coro, sugerir o tom, separar sílabas e listar os acordes do tom.
- **Banco:** versões da cifra, correções de hinos guardadas à parte do original, coleções, áudios por voz e aviso quando outra pessoa salvou antes.
- **Espaço:** áudios reduzidos antes do envio e um medidor do espaço usado, por causa do limite de 1 GB do banco gratuito.
- Título repetido é bloqueado. Música em setlist atual ou futuro não pode ser excluída.

**Maior risco:** a qualidade da leitura da cifra colada. Vou testar com cifras reais do ministério, fora do repositório, antes de fazer a tela.
**Pronto quando:** você cola uma cifra real, corrige e abre no Leitor sem ajuda.
**Issues:** #14, #16 e #17.

## Fase 6 · Montar e publicar setlist

**Entrega:** o ADM monta a semana, publica e compartilha a imagem.

- **Banco:** o ADM edita um rascunho, e os membros leem só a última versão publicada. Isso resolve a mudança que hoje aparece na hora e já cria o histórico de versões.
- Publicação tudo ou nada, setlists especiais, cópia para outra semana e imagem para o WhatsApp.
- "Cantada em 13 dez" vem dos setlists publicados, sem depender do Histórico, que fica para depois.
- A opção "Avisar os membros" só aparece na fase 9.

**Pronto quando:** uma falha no meio da publicação não muda nada para os membros.
**Depende de:** fase 5. **Issues:** #20, #21 e #23.

## Fase 7 · Importar escala e tela do líder

**Entrega:** o ADM envia a planilha do mês, confere e publica.

- **Núcleo, com testes primeiro:** ler linhas e colunas, datas, dois nomes na mesma função, sugestão de quem é cada nome e comparação com a escala no ar.
- **Banco:** importação guardada como rascunho até publicar, apelidos lembrados e volta atrás. Quem continua na mesma função mantém a resposta.
- **Tela do líder:** placar de respostas, recados e troca de pessoa.
- O leitor de planilhas é baixado só ao abrir a importação.

**Pronto quando:** as planilhas reais dos últimos meses entram sem correção no código.
**Depende de:** fase 3 e planilhas reais. **Issue:** #25.

## Fase 8 · Migração de teste e piloto

**Entrega:** um grupo pequeno usa o app em um culto de verdade.

- Leitura da exportação do banco antigo por um script que pode ser repetido sem duplicar: membros, músicas, coleções, edições de hinos, favoritos, escala, setlists e papéis. O HCC entra aqui, se os dados estiverem bons.
- Relatório com a contagem antes e depois. Meta: manter os mesmos logins, sem novo cadastro. Isso precisa ser provado no teste.
- Cópia de segurança semanal, montada por nós porque o plano gratuito não tem, e um teste real de restauração antes de entrar a primeira pessoa.
- Piloto com 4 a 6 pessoas, de preferência com pelo menos um iPhone.

**Pronto quando:** o grupo passa um culto sem recorrer ao app antigo.
**Depende de:** decisão 2 e fases 2 a 7. **Issues:** #38 e #39.

## Fase 9 · Avisos

**Entrega:** o celular avisa sobre escala, setlist e recados.

- Central, preferências, aviso importante e envio pelo ADM (página 7).
- Envio com o app fechado: Android e iPhone com o app instalado. Os botões "Vou" e "Não vou" na notificação só funcionam no Android.
- Avisos automáticos no servidor, uma vez só: escala, setlist publicado e aniversários. Proponho enviar pela manhã, e não às 00h01 como no app antigo.
- Entra a opção "Avisar" ao publicar setlist e escala, e entra o lembrete de quem não respondeu.

**Pronto quando:** o aviso chega com o app fechado, abre a tela certa e não se repete.
**Issues:** #10, #11 e #26.

## Fase 10 · Uso sem internet e acabamento

**Entrega:** o app funciona no templo com sinal ruim.

- Fila de respostas, favoritos e rascunhos que sobe sozinha, com aviso quando algo é recusado.
- Todos os estados "sem internet" do quadro.
- Revisão de acessibilidade, velocidade em celular simples, aviso de versão nova e registro de erros.

**Pronto quando:** em modo avião, uma pessoa abre setlist, cifra e escala, responde presença, e a resposta sobe ao reconectar.
**Issue:** #37.

## Fase 11 · Troca do app antigo

**Entrega:** todo o ministério no app novo.

- Data combinada com a liderança, app antigo só para leitura, migração final e conferência do relatório.
- Links antigos levando para a tela equivalente.
- Caminho de volta escrito antes do dia da troca.

**Atenção:** financeiro, inventário, Academia, ensaios e histórico não estão na v1. O app antigo precisa continuar disponível para eles, ou a troca espera.
**Issue:** #40.

---

## Telas que faltam desenhar

Nenhuma trava o começo. Eu desenho e trago para aprovação no início da fase indicada.

| Tela | Fase |
|---|---|
| Cadastros recusados | 2 · aprovada (12a a 12g) |
| Ajuda do ADM para quem não recebeu o e-mail de senha | 2 · aprovada (12h a 12o) |
| Medidor de espaço dos áudios | 5 |
| Setlist especial visto pelo membro | 4 |
| "Tirar acorde" no painel do editor | 5 |
| Títulos parecidos, músicas sem tom e coleções | 5 |
| Semanas passadas e cópia para outra semana | 6 |
| Trocar pessoa durante a conferência da planilha | 7 |
| Escolher pessoas e funções ao enviar aviso | 9 |
| Gestão no computador: setlist, escala e membros | depois do piloto |

## Fora da v1

Financeiro e PIX, inventário, Academia, ensaios, histórico, ferramentas, projetor, trilha de auditoria e importador do Telegram (issues #8, #18, #22, #28 e #31 a #36). O tour e as boas-vindas da issue #9 também não foram desenhados. O Ao vivo saiu do produto (#24).

## Maiores riscos

| Risco | Como reduzo |
|---|---|
| Não conseguir os dados do banco antigo, ou eles virem incompletos | Pedir uma primeira exportação já na fase 0, porque ela só é usada na fase 8 |
| O código do Supabase nunca rodou de verdade | Ligar ao banco real na fase 2, antes das outras telas |
| Cifras e planilhas reais fugirem do padrão | Testar com exemplos reais antes de fazer a tela |
| Avisos no iPhone dependerem da instalação | Testar no piloto e ensinar a instalar no primeiro acesso |
| Banco gratuito pausar, encher ou perder dados | Consulta diária, cópia semanal testada, limite por arquivo e transferência para o plano pago se apertar |
| Gmail bloquear o envio | Ajuda manual pelo ADM principal e troca de serviço só na configuração |
| Trocar cedo demais | Piloto pequeno, app antigo em leitura e caminho de volta escrito |

## Próximo passo

**Fase 2 em andamento.** O banco está pronto e aplicado só no projeto de testes, com dados fictícios (`supabase/dados-ficticios.sql`). As quatro falhas de acesso da fase 2 foram corrigidas. Faltam as telas de entrar, cadastro, aprovação e perfil, e depois a mesma migração na produção.

Ainda dependem de você, sem travar o começo:

1. Verificação em duas etapas ligada no Gmail do ministério, para criar a senha de app.
2. A primeira exportação do banco antigo (decisão 2).
