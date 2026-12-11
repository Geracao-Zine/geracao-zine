<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Deploy

O deploy e automatico a partir da `master`: `.github/workflows/deploy.yml`
encadeia `testes -> imagem -> deploy`. Os testes rodam contra um servico
`postgres:17` do proprio workflow, porque sem banco 76 testes sao pulados e um
deles falha — o job ficaria verde sem ter exercitado as rotas.

O build acontece no runner do GitHub, nao na VPS. O requisito minimo da VPS e
1 GB de RAM e o build do Next consome quase isso: compilar no servidor durante a
atualizacao derruba o app. A VPS so baixa a imagem do GHCR e o `compose up` usa
`--no-build`.

`scripts/deploy.sh` roda no servidor e concentra a troca: guarda a imagem atual
como `geracao-zine:anterior`, puxa a tag `sha-<curto>`, marca como
`geracao-zine:latest` (que e o que o compose referencia) e sobe com
`--force-recreate`. Se o healthcheck nao ficar `healthy`, volta a imagem
anterior e sai com codigo 1.

O `Dockerfile` tem quatro estagios: `deps`, `builder`, `migrator` e `runner`. O
`migrator` existe porque o CLI do Prisma so e necessario para aplicar as
migrations, mas nao pode entrar no `node_modules` do app: o standalone ja tem
suas proprias copias resolvidas e misturar as duas arvores quebra a resolucao.
Ele instala so `prisma` e `dotenv`, em `/migrate`, e esse diretorio e copiado
para `/app/migrate` na imagem final.

O `docker-entrypoint.sh` roda `prisma migrate deploy` antes de `node server.js`.
Consequencias praticas:

- Deploy em banco vazio cria as tabelas sozinho. Sem isso a primeira consulta
  falha com `relation "zines" does not exist`.
- Se as migrations falharem apos `MIGRATE_TENTATIVAS` (padrao 5), o container
  sai com codigo 1 e nao sobe o servidor. Preferimos falhar alto a servir uma
  app que responderia 500 em toda rota de dados.
- Sem `DATABASE_URL` as migrations sao puladas e o servidor sobe mesmo assim.
- O CLI roda como o usuario `nextjs`, entao o diretorio copiado precisa manter
  permissao de leitura e execucao.

## Fluxo de entrega de issue

Ao concluir uma issue: implementar, validar com lint/typecheck/testes/build,
commitar na `master`, acompanhar o workflow `Testes e deploy`, atualizar o
`ROADMAP.md` (item, lista de fechadas, fila e grafo) e comentar/fechar a issue
com commit, run do CI e verificacao de producao. O comentario deve dizer que foi
gerado por agente de IA em nome de quem pediu.

Credenciais do ambiente: o `gh` nao esta autenticado e o
`OH_GIT_CREDENTIAL_ACCESS_TOKEN_GITHUB` so serve de credencial de git (a API
responde `Bad credentials` com ele). Para conferir acesso use
`git ls-remote` para leitura e `git push --dry-run` para escrita; para a API,
`gh` precisa de login antes.

## Marca e identidade

`MARCA.md` e a fonte de verdade sobre nome, logotipo, cores, tipografia, ativos
digitais e estrategia de registro. Leia antes de mexer em branding, textos
institucionais ou imagens de compartilhamento.

- **Nome de exibicao:** `Geração Zine` (duas palavras, acento, G e Z
  maiusculos). Em URL, pacote, imagem Docker e identificador tecnico, use
  `geracao-zine` ou `Geracao-Zine`, sem acento. Nao use a forma tecnica em texto
  publico.
- **Cores de marca:** os tokens vivem em `src/app/globals.css` (`--orange`,
  `--purple`, `--purple-dark`, `--background`, `--foreground`). Nao invente hex
  novo sem atualizar o token e `MARCA.md`.
- **Logotipo:** `logo_transparente.png` (marca GZ, 1160x864, com alfa) e usada
  na navbar, no menu mobile e no favicon. `logo-geracao-zine-laranja.svg`
  (versao completa vetorial, 678x876) e usada na home. `logo-geracao-zine.png`
  (fundo branco) e `logo-geracao-zine.svg` (caminhos pretos) sao as fontes da
  arte. `logo-gz.png` e a mesma marca com fundo branco. O antigo
  `GeraçãoZine.png` foi removido; `logo_transparente.png` continua como fixture
  em `tests/cover-image.test.mjs`.
- **Marca em revisao:** existe um brainstorm pendente no `ROADMAP.md` que pode
  mudar nome, logotipo e paleta. Nao trate "Geração Zine" como marca registrada
  nem prometa exclusividade.
- **Ativos novos:** antes de criar favicon simplificado, versao monocromatica,
  avatar social, imagem Open Graph ou arquivo vetorial, registre a decisao e o
  caminho em `MARCA.md`.

## Apoio financeiro

A página `/Support` lê `src/lib/apoio.ts` e oferece um único canal: Apoia.se.
Não exponha chave Pix nem dados bancários no código. O perfil do Apoia.se ainda
está em criação: enquanto `apoiaSe.emCriacao` for `true`, a página mostra o
aviso e mantém o link combinado. Ao trocar a URL real, atualize a constante e o
aviso juntos. Taxas de plataforma mudam; confira na fonte antes de alterar o
texto de transparência.

## Login com Google

O fluxo tem dois pontos de espera, e cada um tem prazo proprio:

- **Script do GIS** (`src/lib/auth/gis.ts`, `GIS_TIMEOUT_MS`): se o
  `accounts.google.com/gsi/client` for bloqueado por extensao, proxy ou rede, a
  promessa nunca resolveria e o botao ficaria inutilizavel. No timeout o script e
  removido do DOM e a promessa memorizada e liberada, para que um novo clique
  tente novamente.
- **POST /api/auth/google** (`src/lib/auth/client.ts`, `LOGIN_TIMEOUT_MS`): um
  servidor que aceita a conexao e nao responde deixaria o botao em "Entrando…"
  para sempre.

O relogio do carregador do GIS e injetavel, seguindo `src/lib/debounce.ts`, para
os testes nao esperarem tempo real. No client o prazo vem de
`AbortSignal.timeout`, que degrada para "sem prazo" em navegador que nao tem a
API: perder o login inteiro seria pior que perder o prazo.



## Testes de integracao com Postgres

Os arquivos de teste rodam em paralelo contra o mesmo banco. Duas regras
evitam corrida entre eles:

- **Nunca rode duas suites ao mesmo tempo no mesmo banco.** Uma execucao
  concorrente de `npm test` faz o `limpar()` de um arquivo apagar as contas que
  o outro acabou de criar, e a falha aparece como
  `Foreign key constraint violated on the constraint: zines_ownerId_fkey`.
- **Um teste no escopo raiz declarado antes dos hooks quebra a suite.** O
  `after` do escopo dispara assim que o `before` termina, apagando os usuarios
  recem-criados. Testes que nao usam o banco (ex.: 401 sem sessao) ficam no fim
  do arquivo, depois dos hooks.
- **`npm test` nao carrega o `.env`.** Nem o `node --test` nem os testes leem o
  arquivo: `DATABASE_URL` so chega por variavel de ambiente exportada no shell.
  Cada arquivo de teste de banco faz `if (!process.env.DATABASE_URL)` e registra
  **um unico skip** no lugar do bloco inteiro. Consequencia: sem a variavel, os
  testes desses blocos nao falham nem sao contados (hoje sao ~49 testes que viram
  5 skips), entao a suite passa verde com um total menor. Se a variavel apontar
  para um Postgres inalcancavel vai o oposto: todos os testes do bloco rodam e
  falham com `Can't reach database server`, entao **um numero alto de falhas
  costuma ser ambiente, nao regressao** — confira com
  `grep -c "Can't reach database server"` antes de culpar o codigo. Para rodar
  contra o Postgres local:

  ```bash
  set -a; . ./.env; set +a; npm test
  ```

  O `dotenv` existe nas dependencias, mas o runner dos testes nao o usa.
- A listagem publica e global: assercoes sobre ela devem filtrar pelos ids
  criados no proprio teste, nunca comparar a lista inteira. Com sessao,
  `?scope=public` omite os zines do proprio leitor; a lista sem escopo e
  "Meus". A biblioteca nao repete os zines de quem esta olhando.
- **Zine nasce privado.** `visibility` tem `@default(private)` no schema e
  `newZineFrom` repete o padrao. Teste que precisa de um zine visivel a outra
  pessoa deve dizer `visibility: "public"` — sem isso ele some da listagem
  publica e a falha aparece longe da causa.
- A listagem publica exige `?scope=public`. Sem o escopo, `GET /api/zines`
  devolve os zines do dono da sessao, e nao a biblioteca.
- **Criar abre `/Create`, nao o editor.** Os CTAs da home, do menu e da
  biblioteca passam pela tela de entrada, que escolhe entre um zine novo
  (limpando o rascunho local) e a retomada do rascunho. So o botao de continuar
  ou o de comecar levam para `/Editor`; abrir um zine existente continua indo
  direto para `/Editor?zine=<id>`.
- **O id do zine criado vai para a URL.** `useZineEditor` grava `?zine=<id>`
  com `history.replaceState` assim que o primeiro salvamento cria o zine. Sem
  isso, recarregar a pagina voltava a "rascunho local" e o salvamento seguinte
  criava outro zine para o mesmo texto — a origem das duplicatas na aba "Meus
  zines". Como a URL passa a apontar para o zine recem-criado, o efeito de
  abertura precisa ignorar `zineId === conta.zineId`; buscar novamente
  sobrescreveria o rascunho em digitacao pela copia do banco.
- **PATCH em zine apagado recria.** `atualizarZineNaConta` responde 404 com
  `zine_nao_encontrado` quando o zine sumiu (apagado em outra aba) e, nesse
  caso, faz um POST em vez de devolver erro. Outros erros nao viram zine novo.
- O seletor de visibilidade mostra estado ("Privado"/"Publico"), nao acao.
  "Divulgar" como valor selecionado de um zine ja publico confundia.
- A biblioteca tem pagina propria em `/Library` (`src/app/Library/page.tsx`),
  que apenas monta o `BibliotecaDaHome` com cabecalho e `metadata`; a home
  mostra o mesmo componente na ancora `#biblioteca`. O `LibraryNav` e uma faixa
  de abas inline acima da lista, nas duas larguras. A barra inferior do layout
  **nao muda de tela para tela** e mostra sempre Home, Criar, Biblioteca, Apoie
  e Menu. `/Library/[id]` continua sendo a leitura de um zine. O titulo da aba
  fica embaixo do icone (`flex-col`) no celular e ao lado no desktop.
- **A barra inferior acomoda qualquer quantidade de destinos.** O `NavLinks`
  usa `grid-flow-col auto-cols-fr` no lugar de `grid-cols-2`: com tres itens o
  `grid-cols-2` quebrava a linha. Quem acrescentar um destino nao precisa mexer
  no CSS.
- **Metadados de rota que e `"use client"` vao no `layout.tsx` do segmento.**
  `/Library/[id]` e cliente, e componente de cliente nao exporta
  `generateMetadata`. O layout do segmento roda no servidor e resolve isso sem
  transformar a pagina em server component. Nesta versao do Next, `params` e
  `Promise` e precisa de `await`. A montagem do titulo/descricao fica em
  `src/lib/zines/share.ts`, que e testavel sem banco; o layout so delega.
  Metadado de zine privado cai no mesmo texto generico do inexistente — o
  cartao social circula fora do site, entao ele nao pode revelar o que o corpo
  da pagina esconde.
- **`--purple-dark` nao serve como cor de texto no tema escuro.** Sobre
  `#0D0D0D` ele da 2.0:1 de contraste — ilegivel. O token `--purple-light`
  (`#C084FC`, 7.4:1) existe para isso: use `dark:text-[var(--purple-light)]` em
  qualquer acento textual. `--purple` tambem nao passa (3.4:1). Ao conferir cor
  no navegador, lembre que o Chromium devolve `lab(...)` para cores do Tailwind
  v4 — converta para RGB pintando num canvas antes de calcular contraste, senao
  o numero sai errado.
- **`next start` nao serve o build com `output: "standalone"`.** Ele responde as
  rotas, mas os arquivos de `/_next/static` voltam 500 (sem CSS, a pagina parece
  quebrada e as cores computadas saem pretas). Para testar de verdade, copie
  `.next/standalone`, `.next/static` e `public` para um diretorio e rode
  `node server.js`, que e o que o Dockerfile faz.

## Navegacao do celular

O celular tem uma unica barra fixa no rodape (`BarraInferior`), com home, Criar,
Biblioteca, Apoie e hamburguer. A `Navbar` do topo existe so a partir de `md`
(`hidden md:block`) e mantem o logo; no celular o logo sai e a home vira o
icone de casa.

O menu e o mesmo em todas as telas. Nenhuma pagina desenha controles proprios na
barra: as abas da biblioteca (`LibraryNav`) ficam inline acima da lista, dentro
da home e de `/Library`, e nao alteram a barra inferior.

O hamburguer do celular tem tres faixas: no cabecalho, logo + conta
(`MenuDoPerfil`, com foto e "Editar perfil") + o X; no meio,
a navegacao, que e a unica parte rolavel; no rodape fixo, configuracoes e sair.
O rodape usa `pb-[calc(1rem+env(safe-area-inset-bottom))]` para nao encostar na
area de gestos. Sair abre a propria `ModalSair` da `BarraInferior`, senao haveria
duas confirmacoes com os mesmos `id`. No desktop, o botao `Menu`
(`MenuDoSiteDesktop`) mostra a foto de quem entrou e abre, no clique, a mesma
navegacao, perfil, editar perfil, configuracoes e sair; sem sessao, o mesmo painel
oferece o login. O menu fecha no Esc, no clique fora e no historico. A tela
`/Configuracoes` fica em `src/components/Configuracoes` e usa
`obterPerfilProprio`/`salvarPerfil` para o interruptor de perfil publico.

## Conta: inativar e excluir

`User.deactivatedAt` pausa a conta sem apagar dados. Enquanto a data existe, o
perfil e os zines publicos somem das consultas publicas, `ownerIdFromSession`
recusa o JWT e `/api/auth/me` responde 401 `conta_inativa`. O proximo login com
Google limpa a data; `profilePublic` e as escolhas do perfil continuam intactos.

As acoes ficam em `PATCH /api/conta` (corpo `{ "acao": "inativar" }`) e
`DELETE /api/conta`. As duas exigem sessao e mesma origem, e respondem limpando
o cookie. A exclusao e logica: uma transacao grava `User.deletedAt` e
`Zine.deletedAt` em todos os zines do dono. Nenhuma linha e apagada. O login
recusa a conta excluida com 403 `conta_excluida`, e as consultas publicas,
listas de conexoes e favoritos filtram `deletedAt`; a recuperacao e apenas
administrativa.

A confirmacao fica em `ModalConfirmacaoConta`. Excluir exige digitar `EXCLUIR`;
sem isso o botao fica desabilitado. O modal usa `<dialog>` nativo para foco preso
e fechamento com Esc.

Alturas ficam em tokens de `globals.css`:

- `--navbar-height` e `0rem` no celular e ganha a altura medida pelo `Navbar`
  (via `ResizeObserver`) a partir de `md`.
- `--barra-inferior` e a altura da barra do rodape mais `safe-area-inset-bottom`.
- `--altura-conteudo` e `100vh` menos as duas. Paginas usam
  `min-h-[var(--altura-conteudo)]`; calcular isso por pagina ja gerou rolagem
  fantasma.

Texto sobre `--orange` e escuro (`--on-orange`): branco sobre laranja da 2.65:1.

## Dependencias e vulnerabilidades

`npm audit` e `npm ls` sao a fonte de verdade local. O numero do banner de push
("GitHub found N vulnerabilities on ... default branch") **nao** e o estado
atual do codigo: ele conta todo alerta aberto do repositorio, incluindo os de
versões antigas do lockfile no historico, que ficam abertos ate serem
reconciliados. Em 19/11/2026 o banner dizia 100 (8 criticas) enquanto o
`master` tinha 1 advisory real e nenhuma critica. Auditar os 14 lockfiles do
historico reproduz o numero: 103 pares (pacote, advisory) distintos.

As 5 criticas do historico sao todas de versoes antigas, nenhuma no `master`:

| pacote | versao | advisory                                        |
| ------ | ------ | ----------------------------------------------- |
| next   | 16.1.6 | GHSA-2464-fhr4-w9xw, GHSA-2xp9-vwfh-vxw4 (RCE)  |
| next   | 16.1.6 | GHSA-673q-mjm6-r5xr, GHSA-p293-qw3h-jr36 (RCE)  |
| jspdf  | 4.2.0  | GHSA-wfv2-pwc8-crg5 (HTML Injection)            |

As quatro RCE do Next sao sem autenticacao e a mais exigente so corrige em
**16.4.1**; o `master` esta em 16.4.6. O jspdf nunca era importado e foi
removido em vez de atualizado. `tests/dependency-overrides.test.mjs` trava
`next >= 16.4.1` e a ausencia do jspdf, entao uma regressao falha o `npm test`.

Para saber o que vale hoje, audite o lockfile do commit atual:

```bash
npm audit --json | python3 -c "import json,sys; d=json.load(sys.stdin); print(d['metadata']['vulnerabilities'])"
```

Para conferir uma ref ou o historico sem confiar no `npm audit`, use o OSV, que
e a base de onde o Dependabot tira os alertas:

```bash
curl -s https://api.osv.dev/v1/querybatch -H 'Content-Type: application/json' \
  -d '{"queries":[{"package":{"name":"next","ecosystem":"npm"},"version":"16.1.6"}]}'
```

Ao interpretar faixas de versao do OSV/GHSA, note que o formato vem como
`">= 16.0.0, <= 16.4.0"`: comparar quebrado por espaco gera o token `16.0.0,`
e devolve falso negativo. Confira o parser com uma versao sabidamente
vulneravel (`next@14.0.0` casa com 37 advisories) antes de concluir que a
arvore esta limpa.

O `/dependabot/alerts` responde 403 aqui (token de GitHub App), e o GraphQL
`vulnerabilityAlerts` devolve `totalCount: 0` sem permissao de seguranca —
`lodash/lodash` tambem devolve 0, entao **nao use esse campo como prova de que
esta limpo**.

O `effect` entra por `prisma > @prisma/config`, que o fixa em `3.20.0`. A faixa
`<=3.22.0` tem ReDoS (GHSA-7589-6fvf-x4pw), por isso o `overrides` no
`package.json` forca `3.22.5`. Nao remova o override sem rodar `npm audit`: o
`npm audit fix` sugere `prisma@6.12.0`, que e downgrade de major e quebra o
schema 7.

Branches antigas (`feat/*`, `openhands/*`) ainda trazem `effect@3.20.0` no
lockfile e continuam gerando alerta. Se forem mergeadas, o merge precisa
trazer o `overrides` do `master` junto.

Validado que o override nao quebra o CLI: `prisma validate`, `prisma generate`
e `prisma migrate deploy` carregam `prisma7.config.ts`, que e quem usa o
`@prisma/config`. O `npm ci` do Dockerfile respeita o campo `overrides`.

## Renderizacao de pagina na tela

`src/components/PaginaDesenhada` e o **unico** componente que desenha uma pagina
em SVG. Ele consome `panelDrawables(layout)`, os mesmos comandos que o PDF usa,
entao tela e papel nao divergem. `PoemPreview` (revisao) e `CarrosselDoZine`
(leitura) delegam para ele; nao reintroduza um `<svg>` nesses dois, porque o
teste `tests/preview-parity.test.mjs` reprova — dois desenhos viram duas coisas
para manter em sincronia.

O fundo sai do mesmo `PanelLayout`: `layoutPanelElements` resolve
`page.background` para hexadecimal e devolve `layout.background`, que
`PaginaDesenhada` pinta como `<rect>` e o PDF como `drawRectangle`. Branco e o
padrao e nao gera retangulo, para nao gastar tinta. A cor do zine
(`draft.background`) vale para a capa e para as poesias sem override; a cor
propria da pagina (`poem.background`) vence. Tela e papel precisam continuar
lendo o mesmo `layout.background`, senao a previa mente sobre a impressao.

## Aviso de resolucao para impressao

`src/lib/pdf/print-resolution.ts` calcula o dpi efetivo a partir dos pixels
naturais da imagem e do retangulo que o PDF desenha (`imageBoxFor` +
`imageRect`/`coverImageRect`). O limiar `PRINT_DPI_TARGET` (300) fica em
`src/lib/pdf/layout.ts`; o aviso aparece na capa e em cada poesia e some quando
a imagem tem 300 dpi ou mais.

Componentes de tela nao importam `@/lib/pdf`: usam `@/lib/print-resolution`, que
reexporta apenas a conta. Assim `pdf-lib` continua fora do bundle do editor e o
teste `tests/domain-layers.test.mjs` continua valendo.

## Ajuste de imagem

`src/lib/image-adjust.ts` concentra a geometria das alcas e reexporta
`imageBoxFor`, `imageRect` e `imageClip` para os componentes de tela nao
importarem `@/lib/pdf` diretamente. A escala e uniforme por padrao;
`stretchX`/`stretchY` so entram no `PageImage` quando o autor marca "Proporcao
livre". Em `layoutPanelElements`, a altura reservada para o texto e
`imageBox.height`, nao a altura do retangulo ampliado: a imagem pode crescer e
ser recortada sem empurrar o texto para fora do painel.

O recorte usa `offsetX`/`offsetY`, limitados a -0.5..0.5 para a imagem nunca
abrir faixa branca na moldura. `panPatch` move so o deslocamento, sem tocar em
`scale`; `visibleCropRect` deriva o retangulo visivel e `centralizePatch` volta
ao centro. Arrastar a moldura no `AjusteDeImagem` aplica `panPatch`; o preview e
o PDF recortam pelo mesmo `imageClip`.

## Limites de imagem

`src/lib/imagens/limits.ts` concentra os tetos: 4 MB por arquivo depois da
recomposicao, 20 MB para o original, 16 imagens por zine e 300 dpi para o alvo de
impressao. `podeAdicionarImagem` permite trocar a imagem da mesma pagina sem
contar uma nova; `mensagemLimiteImagens` e usada no toast.

`recomporParaImpressao` roda no navegador antes do upload: calcula o alvo com
`printTargetSize` (nunca amplia), redesenha no canvas e recomprime JPEG em
qualidade 0.82. O alvo vem do painel da dobra ou da faixa da poesia via
`printPixelsFor` + `imageBoxFor`. `enviarImagem` recompoe antes de checar os 4 MB;
o servidor continua validando bytes e dimensoes. O teste de teto do PDF gera 16
imagens de ruido e exige menos de 32 MB.

## Hooks que medem com fontes reais

`usePaginasDoZine` mede o zine inteiro (capa + poesias) uma vez e devolve as
paginas na ordem de leitura. Dois cuidados que custaram um bug:

- Dependa do **conteudo** das entradas (`JSON.stringify` numa chave), nunca da
  identidade: quem chama recria `poemPages(doc)` a cada render. Reagir a
  identidade remede o zine inteiro a cada tecla e, no carrossel, travava a
  troca de pagina. O `eslint` proibe ler `useRef` no render
  (`react-hooks/refs`), entao use `useMemo` chaveado pela chave de conteudo.
- A medicao e assincrona (carrega as fontes), entao o primeiro render devolve
  lista vazia. Trate isso como "carregando", nao como "zine vazio" — sao estados
  diferentes e o usuario percebe a diferenca.

## Pendencias de layout e medicao de texto

`draftIssues(draft, images, layout?)` e `stepStatus(draft, step, images, layout?)`
recebem um `DraftLayoutContext` com `panel` (tamanho do painel), `inset` (margem
em pontos) e `fonts` opcionais (`title`/`body`). A checagem de area segura e
geometrica e roda sem fontes; o estouro de texto usa `wrapText` com a fonte real,
por isso so aparece quando as fontes carregam.

`src/lib/wrap-text.ts` exporta `TextMeasurer` (`widthOfTextAtSize`). O `PDFFont`
do pdf-lib satisfaz a interface, entao o dominio mede texto de forma sincrona sem
importar `pdf-lib` em runtime.

`useZineEditor` carrega `loadPanelFonts(cover.titleFont)` apenas quando ha blocos
posicionados e guarda `{ id, fonts }` para nao medir com fonte antiga depois de
trocar a tipografia. O mesmo `layout` alimenta `draftIssues` e `stepStatus`.

## Verificacao visual sem o navegador integrado

A suite automatizada fica em `e2e/*.spec.ts` e roda com `npm run test:e2e`. O
`playwright.config.ts` sobe o build standalone na porta 3100 e usa Chromium. Os
testes de `e2e/dobras.spec.ts` cobrem catalogo, diagramas, modo de impressao,
persistencia e o PDF gerado pelo navegador. Use essa suite para tudo que depende
de DOM, localStorage ou download.

Para investigacoes pontuais, o navegador do agente fica instavel nesta app
(timeouts em `get_state`/click). Use Playwright direto (`pip install playwright`
+ `python3 -m playwright install chromium`), com `page.evaluate` para ler
`getBoundingClientRect`, `getComputedStyle`, `aria-hidden`/`inert` e o texto dos
SVGs. Para provar ausencia de cor, conte pixels do screenshot por faixa de
matiz — e mais confiavel que olhar. Crie uma rota temporaria de fixture em
`src/app/<nome>/page.tsx` e **apague antes do commit**.

Para testar estados de sessao sem banco, suba `next build && npx next start -p
<porta>` e use `page.route` para responder `/api/auth/me` (200 com
`{"user":{...,"legalAccepted":true}}` ou 401), `/api/auth/config`
(`{"googleClientId":null}`) e `/api/zines**`. `legalAccepted: true` e obrigatorio:
sem ele o `ModalAceiteLegal` cobre a tela e intercepta todos os cliques. Use
`viewport={"width":390,"height":844}` — o navegador do agente abre em 1920px, onde
o menu mobile (`md:hidden`) nem renderiza.

Para testar o editor sem manipular o canvas, grave um `ZineDraft` serializado em
`localStorage["geracao-zine:draft"]` e recarregue `/Editor`. A etapa Revisao
mostra `editor.issues`; use isso para conferir avisos de layout direto no deploy.

O dev server nem sempre esta na porta que se espera: `npm run dev` reclama
"Another next dev server is already running" e reaproveita a que existir
(aqui, 3000). Confira a porta no log antes de testar.

## Componentes que somem sem configuracao

`BotaoEntrar` devolve `null` quando `GOOGLE_CLIENT_ID` nao esta definido, e o
`.env` de desenvolvimento so traz `DATABASE_URL`. Para ver o botao de verdade,
acrescente um id ficticio ao `.env` (o Next recarrega sozinho), capture o que
precisa e **restaure o arquivo**. Guarde o backup fora do repositorio: `.env*`
esta no `.gitignore`, mas restaurar depois da captura e o que evita commitar
segredo por acidente.

Com id ficticio o script do Google nao carrega e o botao cai no estado "Tentar
novamente" — que e util, porque prova que o fallback herdou o mesmo desenho. Para
o estado normal, espere o botao aparecer com `button:has-text('Entrar com
Google')`; se o texto virar "Tentar novamente", o script falhou e nao adianta
insistir.

Nao tente rodar um segundo `next dev` no mesmo diretorio: o Next 16 detecta o
servidor existente e sai com codigo 7. Copiar o projeto para outro diretorio
tambem nao resolve de imediato — o Turbopack nao segue `node_modules` por
symlink e hardlink falha entre dispositivos (`Invalid cross-device link`).
Use o servidor que ja esta de pe e confie no hot reload.

## Estetica de botao neste projeto

Botao secundario (entrar, sair) e pilula `rounded-full` transparente com borda
`zinc-400`/`zinc-600` e texto em `--foreground`; o hover tonaliza (tinta de 5%
no claro, 10% no escuro) em `duration-300 ease-out`, com
`motion-reduce:transition-none`. Cor de marca solida fica para a acao principal
da tela, senao os dois botoes disputam a mesma atencao. Icone de provedor e
`aria-hidden`: o texto ao lado ja nomeia a acao.

## Avisos, confirmacao e dica: nada de `alert`, `confirm` ou `title`

`alert` e `window.confirm` travam a thread, nao seguem o tema e nao aparecem no
toque do celular; `title` nativo demora cerca de um segundo e nao estiliza. Os
tres tem substituto no app, montados no `layout.tsx`:

- **`Aviso`** (`components/Aviso`) embrulha o `sonner` e exporta `toast`. Use
  `toast.info` para o que so informa (dobra sem layout de exemplo) e
  `toast.error` para o que impede a acao (imagem ilegivel). O `ProvedorDeAvisos`
  posiciona os toasts acima da barra inferior.
- **`Confirmar`** (`components/Confirmar`) e um contexto que devolve uma
  promise: `const confirmado = await confirmar({ titulo, descricao, confirmar,
  perigoso })`. O texto do botao diz a acao ("Remover", "Excluir", "Divulgar"),
  nunca "OK". Use `perigoso: true` quando nao ha desfazer.
- **`Dica`** (`components/Dica`) e o tooltip do Radix no lugar de `title=`. Sem
  rotulo ele devolve o conteudo cru, entao da para passar `rotulo=""` quando a
  explicacao so faz sentido em um estado.

Duas regras que os testes de varredura cobram:

- **Botao desabilitado precisa de um `span` por fora da dica.** Elemento
  desabilitado nao dispara evento de ponteiro, entao o `span` em volta e quem
  recebe o hover. Sem ele a dica nunca aparece justamente no estado em que ela
  explica o motivo.
- **Nao volte a usar `window.confirm`, `alert` nem `title=` em elemento HTML.**
  `tests/dialogos.test.mjs` varre `src/` inteiro atras dos tres padroes e falha
  apontando o arquivo. Os testes de fluxo (`tests/wizard-flow.test.mjs`,
  `tests/meus-zines.test.mjs`, `tests/hook-salvar-conta.test.mjs`) cobram o
  `await confirmar({` no ponto de uso.

## Card da biblioteca: area de clique e autoria

O `ZineCard` de quem nao e o dono abre o zine em qualquer ponto: um `Link`
com `absolute inset-0` cobre o card, em vez de um `<a>` em volta de tudo —
o coracao de favoritar mora dentro do card e link dentro de link nao e HTML
valido nem navegavel pelo teclado.

Duas classes sustentam isso e nenhuma e decorativa:

- `z-10` no chip do coracao, senao ele fica atras da camada e favoritar abre
  o zine;
- `pointer-events-none` na capa, porque ela e `relative` e pinta acima da
  camada — sem isso so o texto abaixo da capa abria o card. O chip devolve o
  clique com `pointer-events-auto`.

Esse bug passou por `tsc`, `eslint` e pela suite inteira: teste de string nao
ve empilhamento. Ao mudar area de clique, confira com `elementFromPoint` no
navegador em vários pontos do card (titulo, capa, tag, rodape, coracao).

A tag `@autor` segue a mesma regra: e um `Link` irmao da camada, com
`relative z-10`, e nao um filho dela. O endereco vem de `author.username`
(`/Perfil/@handle`) quando existe e de `author.id` caso contrario; sem nenhum
dos dois ela continua `<span>`, porque link para lugar nenhum e pior que nenhum
link — e e assim que um perfil desligado chega ao card. Por isso o teste de "tag
aparece uma vez so" conta **duas** ocorrencias de `data-testid="tag-autor"` no
codigo: o ternario escolhe uma em tempo de execucao.

## Categorias da biblioteca

`categories` e o catalogo editorial. O model `Category` (id uuid, slug unico,
name, description, position, timestamps) e criado pela migration
`20261206120000_add_categories`, que tambem insere as categorias iniciais com
`ON CONFLICT DO NOTHING`. Rodar `prisma migrate deploy` ja deixa o catalogo
pronto; nao ha seed separado.

`GET /api/categorias` devolve `{ categorias: [{ id, slug, name, description,
position, zinesCount }] }`, contando so zines publicos de donos ativos.
`GET /api/zines?scope=public&category=<slug>` filtra a biblioteca; o slug
especial `sem-categoria` traz os zines sem `categoryId`. Categoria
desconhecida responde lista vazia, nao erro.

No editor, o seletor fica no painel `SalvarNaConta` e grava via PATCH
`{ categoryId }`; antes do primeiro salvamento a escolha e local e vai junto no
create. Na biblioteca, o filtro de categoria mora na URL
(`?categoria=<slug>`) como a aba, entao link e tela nao divergem; o card mostra
o nome da categoria ao lado do `@autor`.

## Perfil do autor

`/Perfil/[id]` e vitrine e, para o dono, tambem a porta de edicao: avatar (ou a
inicial do nome), nome, `@handle`, bio e os zines. Para os demais a lista e so
`visibility: "public"`; o dono ve tambem os proprios rascunhos. Quem decide e a
sessao — a tela nao filtra nada, so mostra o que veio.

`GET /api/autores/[id]` responde `{ autor: { id, name, avatarUrl, username, bio, profilePublic, zines }, eu }`
sem exigir sessao, e aceita uuid **ou** `@handle` no parametro. A flag `eu` sai
da sessao, nunca do id da URL: um visitante que manda o id do dono recebe
`eu: false`. Cookie invalido e 401, nao visitante — engolir o token forjado
faria um erro de autenticacao parecer acesso publico.

`GET`/`PATCH /api/autores/eu` sao as rotas do dono, e nao existe `[id]` nelas de
proposito: o id vem sempre da sessao, entao nao ha como apontar para outra
conta. `PATCH` e parcial — campo ausente significa "nao mexer" e `null` limpa.

O nome escolhido grava em `displayName`, nao em `name`. `upsertGoogleUser`
sobrescreve `name` e `avatarUrl` a cada login; gravar a escolha em `name` faria
o proximo login apaga-la. `profilePublic` segue a mesma logica: a privacidade
escolhida nao e do Google. `tests/auth-google.test.mjs` guarda esse contrato.

Perfil desligado (`profilePublic: false`) responde 404 para terceiros, inclusive
para quem tem sessao mas nao e o dono. O dono continua enxergando o proprio:
sem isso, desligar trancaria a unica tela onde da para religar. Nos zines, o
`author` perde `id` e `username` (a tag do card volta a ser `<span>`), mas
mantem `name` e `avatarUrl` — some o perfil, nao o credito de autoria.

O `author.id` viaja dentro de `author` em `PublicZine`; `ownerId` continua fora
do payload publico (`tests/zines-routes.test.mjs` guarda isso). Se um dia
precisar do dono no cliente, use `author.id` — nao reabra o `ownerId`.

`assertUuid` tem codigo padrao `zine_nao_encontrado`, e um id de perfil
invalido respondendo "zine nao encontrado" confunde quem depura — por isso
`getPublicProfile` passa `"autor_nao_encontrado"` explicitamente.

O card do dono nao recebe a camada: convivem ali "Editar" e o seletor de
visibilidade, que um link por cima engoliria.

## Termos de Uso e Política de Privacidade

Os documentos vivem na raiz (`TERMOS_DE_USO.md` e `POLITICA_DE_PRIVACIDADE.md`)
e são a fonte única do texto. `src/lib/legal/docs.ts` importa os dois com
`?raw`, converte com `marked` e troca os links relativos do GitHub pelas rotas
`/termos` e `/privacidade`. O mesmo HTML alimenta as páginas públicas e o modal
de aceite. O `next.config.ts` precisa manter a regra do Turbopack para `.md`.

`src/lib/legal.ts` contém só as versões e `aceitouDocumentosAtuais`, sem importar
Markdown: os testes de Node e as rotas de autenticação importam esse módulo, e um
`.md?raw` ali quebraria o runner com `ERR_UNKNOWN_FILE_EXTENSION`.

O aceite é conferido no banco, não no cookie. `ownerIdFromSession` exige as
versões atuais por padrão e responde `403 termos_pendentes`; leituras públicas
passam `{ exigirAceite: false }`. `POST /api/legal/accept` grava data e versão, e
`toPublicUser` devolve `legalAccepted`. No cliente, o `ProvedorDeSessao` monta o
`ModalAceiteLegal` (carregado com `next/dynamic`) quando o usuário está logado e
sem aceite; recusar chama o logout.

Ao publicar uma mudança relevante, atualize a data nos dois `.md` e incremente
`TERMS_VERSION`/`PRIVACY_VERSION` em `src/lib/legal.ts`. O novo aceite invalida
os anteriores automaticamente. `tests/aceite-legal.test.mjs` cobre a regra, os
dados reais dos documentos e o bloqueio/liberação com Postgres.

## Rascunho local depois do login

O espelhamento da conta (`useSalvarNaConta`) grava o texto assim que há sessão,
então quem escreveu antes de entrar não perde nada — a conta já tem o rascunho
no primeiro salvamento automático. O que a 8.4 (#59) acrescenta é a **oferta**
(`useMigrarRascunho` + `components/AvisoMigracao`): avisar que o rascunho mudou
de lugar e deixar escolher entre apagar ou manter a cópia do navegador.

Regras que os testes de `tests/migrar-rascunho.test.mjs` travam:

- A oferta só aparece com `contaGravada` (`conta.estado === "salvo"`). Apagar a
  cópia local antes disso descartaria o único exemplar se o POST falhasse.
- Aceitar apaga o rascunho local; recusar não toca em nada. Os dois caminhos são
  seguros, então o aviso não precisa de confirmação extra.
- A resposta fica em `geracao-zine:migracao` (`aceito`/`recusado`). Sem ela a
  oferta voltaria a cada recarregamento, porque o editor continua espelhando no
  navegador. `limparDecisao` roda no "Começar um novo zine".
- `draftTemConteudo` conta título e texto, não autoria: um nome digitado não é
  rascunho a migrar.
- A marca de "houve escrita sem conta" é feita no callback do debounce, não em
  efeito: `setState` síncrono dentro de efeito é erro de lint neste projeto
  (`Calling setState synchronously within an effect`).

## Blocos de arquivo com QR code

O `QrBlock` não guarda bytes de arquivo: guarda um link público e um rótulo
curto. No papel o leitor aponta a câmera; no PDF digital o mesmo link vira um
atalho anexado (`link-N.url`), então as duas saídas nunca divergem. Isso evita
inflar o PDF e contorna o limite de tamanho de anexo dos leitores.

A validação acontece no desenho, não na digitação. `qrUrlFrom` aceita apenas
`http` e `https`; enquanto o autor edita, o texto cru fica no bloco e o preview
mostra um espaço reservado. O rascunho avisa com `poem-qr-link-<id>` quando o
link não é válido.

Preview, canvas e PDF compartilham a geometria de `src/lib/pdf/qr-block.ts`:
`qrBlockRect` reserva a faixa do rótulo e devolve o quadrado do QR em
`content.qr`. `src/lib/qr.ts` gera a matriz e junta módulos vizinhos em
retângulos (`qrRuns`), com a zona de silêncio já embutida. O PDF desenha os
mesmos retângulos, inclusive em painéis girados.

`tests/qr-block.test.mjs` cobre normalização de URL, rascunho, geometria,
zona de silêncio, anexos distintos no PDF e o aviso de link inválido.
