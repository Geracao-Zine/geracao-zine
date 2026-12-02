# Roadmap — Geração Zine

Documento de ordenação das atividades do projeto. Cada fase tem objetivo, tarefas verificáveis e critério de conclusão. A ordem das fases é intencional: primeiro estabilizamos a base (build, deploy, bugs), depois padronizamos o código, e só então construímos o fluxo de criação e diagramação, que é a parte mais complexa e depende de uma base confiável.

## Visão

O Geração Zine é uma plataforma web para criadores independentes produzirem zines autorais e imprimíveis. O resultado final de cada sessão é um PDF pronto para impressão, diagramado conforme uma dobra escolhida pelo autor.

## Princípios

- O PDF é o produto. A interface existe para chegar nele.
- Pouca informação por vez: o autor cadastra, revisa e adapta aos poucos, sem formulários gigantes.
- O que o autor vê na tela precisa ser o que sai na impressão.
- Nenhuma funcionalidade nova entra sem build, tipagem e lint verdes.

## Estado atual (auditoria)

Levantamento refeito em 01/12/2026, sobre a `master` em `361e991`, depois das fases 1 a 6 e do avanço das fases 7 a 10.

**O que funciona**

- Build, tipagem e lint verdes (`npm run build`, `npm run typecheck`, `npm run lint`).
- Mais de 850 testes automatizados no CI com Postgres, todos passando. Sem `DATABASE_URL`, os blocos de banco são pulados e a suíte roda com total menor.
- Rotas: `/`, `/Create`, `/Editor`, `/Library` (redireciona para `/#biblioteca`), `/Library/[id]`, `/Perfil/[id]`, `/Perfil/editar`, `/Configuracoes`, `/Support`, `/termos` e `/privacidade`.
- Tela de entrada (`/Create`) para começar do zero ou continuar o rascunho, seguida do cadastro em quatro etapas com rascunho local (debounce de 250 ms).
- Doze dobras com imposição implementada (T1–T12), em frente única e frente e verso.
- Motor único de medição alimentando preview e PDF, com ajuste de fonte por bisseção.
- Imagem no modelo de página, no PDF e como capa, inclusive imagem local escolhida no editor (sem upload persistente).
- Login com Google, sessão em JWT e tabela `users` no Postgres via Prisma.
- Zines salvos na conta, lista "Meus zines", visibilidade privada/pública, biblioteca pública na home com busca e filtro por dobra, favoritos e leitura de zine público.
- Menu enxuto e igual em todas as telas: Criar e Apoie, sem o item Biblioteca; no celular, Home, Criar, Apoie e Menu.
- Conta no menu: no desktop a foto redonda abre editar perfil, configurações e sair no hover; no celular o hambúrguer tem seções com separadores, perfil com foto e configurações no fim. `/Configuracoes` reúne conta, perfil público e documentos legais.
- Perfil público do autor com `@handle`, bio, edição pelo dono, perfil desligável, seguir/deixar de seguir e lista de conexões.
- Configurações da conta com inativação reversível e exclusão lógica em cascata; inativar esconde perfil e zines públicos e entrar de novo reativa, enquanto excluir desativa conta e zines sem apagar linhas.
- Editor livre com texto, título, formas, seleção, arraste, redimensionamento, ordem de empilhamento, trava, página em branco e cor de fundo por zine/página.
- Termos, Política de Privacidade e aceite legal obrigatório; página de apoio com Pix, Apoia.se e transparência de custos.
- Deploy em Docker com Nginx, TLS e rollback documentados; deploy automatizado por GitHub Actions + GHCR + Coolify.

**O que falta**

| # | Pendência | Onde |
|---|---|---|
| P1 | Upload e armazenamento persistente de imagens, com limites e recomposição | `src/lib/image-store.ts`, issue #49 |
| P2 | Redimensionar com proporção travada, recorte e aviso de DPI | issues #50, #51 e #52 |
| P3 | Migrar o rascunho local para a conta no primeiro login | issue #59 |
| P4 | Reaproveitar zine alheio (bloqueada por decisão de schema) | issue #61 |
| P5 | Cota, moderação e remoção de conteúdo público (decisão pendente) | issue #63 |
| P6 | Templates prontos, imagem no canvas, área segura e persistência do layout livre | issues #70 a #75 |
| P7 | Upload de avatar, links no perfil, destaque e moderação do perfil | itens 10.2, 10.4, 10.7 e 10.8 |
| P8 | Qualidade e lançamento: validação física, hifenização, acessibilidade, Lighthouse e revisão jurídica | 6.2.5, 6.3.6, 5.8, 4.6 e pendências jurídicas |

## Fase 1 — Node e dependências

Objetivo: base reprodutível, lint funcionando e versões alinhadas.

- [x] 1.1 Fixar a versão do Node com `.nvmrc` (Node 26 LTS) e declarar `"engines": { "node": "26.x" }` no `package.json`.
- [x] 1.2 Alinhar `@types/node` com a versão real do runtime (hoje `^20` com Node 24).
- [x] 1.3 Corrigir `eslint-config-next` de `0.2.4` para `^16.4.6` e validar `npm run lint` (resolve B1).
- [x] 1.4 Atualizar dependências de patch/minor: `next`, `react`, `react-dom`, `tailwindcss`, `@tailwindcss/postcss`, `eslint`, `@types/react`, `@types/react-dom`, `react-icons`, `jspdf`.
- [x] 1.5 Remover `jspdf` se permanecer sem uso após a Fase 6, ou consolidar a geração de PDF em uma única biblioteca (resolve B3). Removido: nunca era importado, o PDF é todo `pdf-lib`.
- [x] 1.6 Avaliar `typescript` 7 em tarefa isolada: `tsc` e `next build` passam, mas `npm run lint` quebra com `typescript-eslint does not support TS 7.0`. Mantido 5.9.3.
- [x] 1.7 Regenerar `package-lock.json`, verificar `npm ci` do zero e confirmar `build` + `lint` + `tsc --noEmit`.
- [x] 1.8 Adicionar `npm run typecheck` (`tsc --noEmit`) como script.

**Conclusão:** clone limpo → `npm ci` → `npm run lint`, `npm run typecheck` e `npm run build` passam sem avisos.

## Fase 2 — Docker e hospedagem em VPS

Objetivo: deploy reprodutível em VPS com imagem enxuta.

- [x] 2.1 `Dockerfile` multi-stage usando `output: "standalone"` no `next.config.ts`: estágio `deps` → `builder` → `runner` (`node:26-alpine`), usuário não-root.
- [x] 2.2 `.dockerignore` cobrindo `node_modules`, `.next`, `.git`, `*.md`.
- [x] 2.3 `docker-compose.yml` com serviço da aplicação, porta configurável, `restart: unless-stopped` e healthcheck em `/`.
- [x] 2.4 Variáveis de ambiente por `.env.example` documentado (sem segredos no repositório).
- [x] 2.5 Roteiro de deploy na VPS: Nginx como proxy reverso, certificado TLS (Let's Encrypt) e headers de segurança básicos. Feito em #9: o README tem a seção de deploy com proxy, certbot e snippet de headers, coberta por `tests/deploy-docs.test.mjs`.
- [x] 2.6 Publicação de imagem (GHCR) e instrução de atualização (`pull` + `up -d`). Feito: o workflow publica `latest` e `sha-<commit>` no GHCR, e o README documenta atualização e rollback.
- [x] 2.7 Documentar no README: requisitos, comandos de build/execução e rollback. Feito: seções "Requisitos", "Como rodar" e "Rollback".

**Conclusão:** `docker compose up -d --build` sobe a aplicação em VPS e responde em HTTPS.

## Fase 3 — Caça e correção de bugs

Objetivo: zerar os defeitos conhecidos e evitar regressão.

- [x] 3.1 Corrigir B2 (classes Tailwind inválidas na navbar). Feito: a navbar usa os tokens do `globals.css` e `tests/navbar-classes.test.mjs` impede a volta das classes inexistentes.
- [x] 3.2 Corrigir B4 (imports mortos) e B5 (`any` em `wrapText`). Feito: nenhum import morto e o `any` virou regra de lint com teste próprio.
- [x] 3.3 Remover B6 (`console.log`) e qualquer log de depuração remanescente. Feito: `tests/no-debug-leftovers.test.mjs` varre o `src` e as chamadas de console ficaram concentradas no módulo de log.
- [x] 3.4 Reescrever o modelo de dados do editor para eliminar B9 e B10: uma lista única e estável de páginas com `id`, sendo a capa um item tipado, não um índice mágico. Feito em #11.
- [x] 3.5 Corrigir B11: palavra maior que a largura máxima deve ser quebrada por caractere. Feito em #12 (`breakWord`).
- [x] 3.6 Corrigir B12: transbordo de poema deve ser controlado (ver Fase 6, ajuste automático de fonte) e, quando ainda assim estourar, gerar continuação identificada. Feito em #24.
- [x] 3.7 Corrigir B13 (altura da navbar via variável, sem `mt-14` fixo) e B14 (fonte do `body`). Feito em #16.
- [x] 3.8 Corrigir B8: a fonte escolhida no cadastro deve valer no preview e no PDF (embutir a fonte no PDF). Feito em #15: `embedZineFonts` embute o TTF e o preview carrega a mesma face.
- [x] 3.9 Corrigir B7: data opcional, editável e persistida. Feito em #14: campo `type="date"` na capa, data ISO no domínio e no rascunho.
- [ ] 3.10 Revisar estados vazios: nenhuma página, título em branco, texto só com espaços, caractere especial e acentuação no PDF.
- [ ] 3.11 Testar em telas pequenas e com teclado (foco visível, navegação por tab).

**Conclusão:** todos os itens B1–B17 fechados ou reclassificados com justificativa; nenhuma perda de conteúdo ao remover páginas.

## Fase 4 — Otimização

Objetivo: carregar rápido e não desperdiçar trabalho.

- [x] 4.1 Carregar `pdf-lib` por import dinâmico apenas ao gerar o PDF, reduzindo o bundle inicial do editor. Feito em #17.
- [x] 4.2 Isolar a geração de PDF em módulo puro, sem dependência de React, permitindo execução fora do componente. Feito em #17: `src/lib/pdf` não importa React e roda em teste com `node:test`.
- [x] 4.3 Memoizar cálculos de quebra de linha e medição de texto; evitar recomputar a cada tecla. Feito: o preview usa `useMemo` por formato. A #18 foi fechada porque a premissa não valia — a medição nunca rodou a cada tecla.
- [x] 4.4 Aplicar `next/image` corretamente nas imagens existentes e revisar o peso dos assets em `src/assets`. Feito na home e na navbar.
- [x] 4.5 Debounce na persistência de rascunho. Feito: gravação local a cada 250 ms e espelhamento na conta a cada 800 ms, com liberação ao sair ou esconder a aba.
- [ ] 4.6 Medir com `next build` e Lighthouse; registrar números antes/depois neste documento.

**Conclusão:** bundle inicial do editor reduzido e geração de PDF sem bloquear a interface perceptivelmente.

## Fase 5 — Padronização de código

Objetivo: um único estilo, tipagem explícita e responsabilidades separadas.

- [x] 5.1 Tipagem explícita: proibir `any`, tipar retornos de função e props; `strict` já está ativo, reforçar com `@typescript-eslint/no-explicit-any` como erro. Feito em #19, com teste que varre o `src`.
- [x] 5.2 Ponto e vírgula obrigatório ao final das linhas de comando, garantido por regra de lint (`semi`) e aplicado em todo o `src`. Feito em #19.
- [x] 5.3 Separar responsabilidades em camadas: `src/domain` (tipos e regras do zine), `src/lib` (quebra de texto, medição, PDF), `src/components` (apresentação), `src/app` (rotas e orquestração). Nenhum componente de tela gera PDF diretamente.
- [x] 5.4 Extrair o estado do editor para um hook (`useZineEditor`). Feito em #20. O cadastro por etapas segue na #22.
- [x] 5.5 Padronizar nomes: componentes em PascalCase, hooks com prefixo `use`, tipos sem prefixo `I`, constantes em `SCREAMING_SNAKE_CASE`. Feito: os 11 componentes são PascalCase, os hooks são `useSession` e `useZineEditor`, nenhum tipo usa prefixo `I` e as constantes são maiúsculas.
- [x] 5.6 Substituir strings mágicas (medidas A4, margens, tamanhos de fonte) por constantes nomeadas em um único arquivo de configuração de diagramação (`src/lib/pdf/layout.ts`).
- [ ] 5.7 Centralizar o design system: remover classes arbitrárias repetidas, usar os tokens já definidos em `globals.css`.
- [ ] 5.8 Revisar acessibilidade básica: `label` associado a `input`, `aria-*` nos seletores, contraste.
- [x] 5.9 Documentar as convenções no README e garantir que o lint as imponha. Feito: seção "Convenções de código" no README; `any` e `semi` são erro de lint com teste que verifica a própria configuração.

**Conclusão:** lint sem exceções, zero `any`, nenhuma regra de diagramação fora de `src/lib`, e um PR de padronização aplicado ao projeto inteiro.

## Fase 6 — Fluxo de criação e diagramação (funcionalidade principal)

Objetivo: o autor cadastra pouco por vez, escolhe a dobra, o sistema diagrama e entrega o PDF pronto para impressão.

### 6.1 Fluxo em etapas curtas

- [x] 6.1.1 Quebrar o cadastro em etapas com salvamento incremental: (1) capa e autoria, (2) poesias, (3) revisão, (4) dobra e impressão. Feito em #22 (PR #36).
- [x] 6.1.2 Persistir o rascunho localmente entre etapas, permitindo voltar e adaptar sem perder o que já foi escrito. Feito em #22.
- [x] 6.1.3 Permitir adicionar, editar, reordenar e remover poesias a qualquer momento, com confirmação em ações destrutivas. Feito: `addPage`, `movePage` e `removePage` operam por `id`, e a remoção pede confirmação.
- [x] 6.1.4 Exibir progresso e pendências (ex.: "2 poesias sem título", "1 página vazia"). Feito: `draftIssues` gera as pendências e o `IssueList` mostra em cada etapa.
- [x] 6.1.5 Só liberar a etapa de dobra quando houver conteúdo mínimo válido. Feito: `canEnterStep` e `stepStatus` barram a etapa no `StepNav`.

### 6.2 Conteúdo de cada página do zine

Cada página do zine (não a folha A4, e sim o painel diagramado) tem esta composição:

- Título (opcional)
- Subtítulo (opcional)
- Data (opcional)
- Texto principal (obrigatório, com área limitada)

Regras de diagramação:

- [x] 6.2.1 O texto principal ocupa uma caixa de área fixa definida pela dobra; ele nunca ultrapassa essa caixa. Feito em #23.
- [x] 6.2.2 Ajuste automático de fonte: buscar por bisseção o maior corpo de fonte entre um mínimo e um máximo que faça o texto caber na caixa, respeitando entrelinha proporcional. Se o mínimo ainda não couber, dividir o texto em continuação com indicativo, nunca cortar em silêncio. Feito em #24.
- [x] 6.2.3 Campos opcionais vazios não reservam espaço: a caixa do texto se expande quando título, subtítulo ou data estão ausentes. Feito em #23.
- [x] 6.2.4 Hierarquia tipográfica fixa por painel: título > subtítulo > data > corpo, com proporções definidas em constantes. Feito em #23.
- [ ] 6.2.5 Respeitar quebras de linha do autor (estrofe e verso) e hifenizar apenas quando necessário. Parcial: `wrapText` já trata cada linha do autor como parágrafo e preserva linha vazia como estrofe; falta a hifenização.
- [x] 6.2.6 Pré-visualização fiel: o mesmo motor de medição alimenta preview e PDF. Feito em #24. O preview também mede no painel da dobra escolhida, não na largura da folha, desde #39.

### 6.3 Catálogo de dobras e templates

Cada dobra é um template com: quantidade de painéis por face, ordem de leitura, imposição (que painel vai em qual posição da folha) e número de páginas exigido.

| ID | Template | Folha | Painéis por face | Páginas por folha | Observação |
|---|---|---|---|---|---|
| T1 | Banner A4 (uma poesia por folha) | A4 retrato | 1 | 1 | Uma poesia por folha, leitura em pé |
| T2 | Duas colunas vertical | A4 retrato | 2 | 2 | Dobra vertical no meio |
| T3 | Duas colunas horizontal | A4 paisagem | 2 | 2 | Dobra horizontal no meio |
| T4 | Quatro retângulos | A4 retrato | 4 | 4 | Dobra em cruz, 2×2 |
| T5 | Minizine de 8 páginas | A4 retrato | 8 | 8 | Dobra e corte clássicos |
| T6 | Tríptico (carta) | A4 paisagem | 3 | 6 | Dobra em três, painel menor para dentro |
| T7 | Dobra em Z | A4 paisagem | 3 | 6 | Leitura alternada, sanfona de 3 |
| T8 | Acordeão (sanfona) | A4 paisagem | 4 a 6 | 8 a 12 | Tiras contínuas, sem corte |
| T9 | Gatefold (portas) | A4 paisagem | 4 | 8 | Duas portas abrem para um painel central |
| T10 | Folha única frente e verso | A4 retrato | 1 | 2 | Uma poesia por face |
| T11 | Fanzine grampeado | Múltiplas A4 | 2 | múltiplos de 4 | Dobra na lombada e grampo |
| T12 | Livrinho de 16 páginas | A4 retrato | 16 | 16 | Minizine estendido com dois cortes |

- [x] 6.3.1 Implementar T1 a T4 (base pedida), com imposição correta e ordem de leitura definida. Feito em #25; a validação em impressão real segue em 6.3.6. Conferido em #39: nenhum painel vaza para a goteira ou para a margem, e a ordem de leitura sai correta nas quatro dobras.
- [x] 6.3.2 Implementar T5 e T11, que já existem como opção desabilitada no seletor. Feito: o minizine impõe as 8 páginas numa folha A4 deitada (capa como página 1, fileira de baixo girada 180° e frente única forçada) e o fanzine grampeado impõe cadernos com (última, primeira) na frente e (segunda, penúltima) no verso, crescendo em múltiplos de 4. Falta só a validação em impressão real, que segue em 6.3.6.
- [x] 6.3.3 Implementar T6 a T10 e T12 como alternativas de dobra. Feito: T6 (tríptico), T7 (dobra em Z), T8 (acordeão), T9 (gatefold), T10 (folha única frente e verso) e T12 (livrinho de 16 páginas) entraram no catálogo com imposição própria. Os planos de página de cada dobra ficaram declarados em `src/lib/pdf/plans.ts`, separados das medidas, e a imposição ganhou o tipo `spread` para frente e verso com páginas fixas. O aviso de excedente passou a valer para toda dobra de número fixo. Falta só a validação em impressão real, que segue em 6.3.6.
- [x] 6.3.4 Cada template define quantas poesias cabem e como paginar quando há mais texto que painéis. Feito em #25.
- [x] 6.3.5 Diagrama visual de cada dobra no seletor, mostrando a ordem de leitura. Feito em #25.
- [ ] 6.3.6 Validar cada template com uma impressão física: dobra, corte, ordem das páginas e legibilidade da margem de segurança.

### 6.4 Impressão e download

- [x] 6.4.1 Opção de apenas frente, ou frente e verso, com imposição de verso espelhada corretamente. Feito em #28: a escolha fica na etapa de dobra, o verso espelha a grade em torno do eixo da dobra (virar na borda longa), a capa reserva o verso em branco e o PDF completa o par quando o número de páginas é ímpar. Conferido em pixels: frente e verso alinham com desvio de no máximo 1 pt e nenhum painel vaza para a goteira ou a margem.
- [x] 6.4.2 Marcas de corte e dobra discretas, com margem de segurança configurável. Feito em #29: cada template declara as dobras e os cortes, o PDF desenha Ls discretos nos cantos e riscos curtos nas bordas (tracejado para dobra, contínuo para corte), e a margem de 0 a 10 mm reduz a caixa de texto no PDF e no preview. O texto nunca entra na faixa de corte.
- [x] 6.4.3 PDF em A4 real (595×842 pt) ou paisagem quando a dobra exigir, sem reescalonamento na impressão. Feito: a página é criada com o tamanho do template e os testes conferem 595×842 e 842×595 em cada dobra.
- [x] 6.4.4 Nome do arquivo gerado a partir do título e da data. Feito: `zineFileName` monta `<titulo-em-slug>-<aaaa-mm-dd>.pdf` reutilizando o `slugify` que já existia (acento vira letra simples, barra e dois-pontos viram hífen, tamanho limitado), então o nome nunca escapa da pasta de downloads. Data ISO mantém os arquivos em ordem cronológica; data ausente ou inválida só some do nome, e título sem letra aproveitável cai em `zine.pdf`. Conferido no fluxo real: "Poesias Incríveis" + 15/03/2026 baixa como `poesias-incriveis-2026-03-15.pdf`.
- [x] 6.4.5 Instruções de dobra e montagem incluídas como página final opcional do PDF. Feito: a opção "Instruções de dobra e montagem" vem ligada por padrão na etapa de impressão e acrescenta uma página A4 retrato depois de todo o miolo. Ela traz o diagrama da folha em escala — dobras tracejadas, cortes contínuos e o número de cada painel, com os slots girados marcados — mais o passo a passo da dobra e a nota de impressão. O diagrama sai do mesmo template da imposição, então nunca diverge do PDF; a folha entra depois do pareamento duplex para não desalinhar frente e verso.
- [x] 6.4.6 Opção de numerar as páginas no PDF, com campo para marcar ou desmarcar na etapa de impressão. Feito: "Numerar as páginas" fica desligada por padrão na etapa de impressão e grava no rascunho como as demais opções. A faixa do rodapé é reservada pelo layout — reservar espaço muda quantas páginas o texto ocupa, e o índice só é conhecido depois de a lista inteira estar montada — e a imposição escreve o número na ordem de leitura: a capa fica sem número e a primeira poesia vira a página 1. As continuações também reservam a faixa, então o número não some justamente nas páginas em que o leitor mais precisa dele. O número é um elemento de texto travado, e não um desenho avulso, para girar junto com o painel no minizine. O preview chega ao mesmo número pela mesma conta: `usePreviewPageStarts` mede todas as poesias com as fontes que o PDF embute e devolve a página inicial de cada uma, então a tela não mostra mais "Página 1" em toda poesia enquanto o papel mostra 4, 7, 11.
- [ ] 6.4.7 Opção de girar a folha por tipo de dobra (vertical/horizontal), para imprimir na orientação oposta sem refazer a imposição.
- [x] 6.4.8 Cor de fundo das páginas, escolhida num disco de cores. Feito: a cor do zine vale para a capa e para as poesias sem cor própria, e cada poesia pode sobrescrever. O fundo entra no `PanelLayout` e é pintado antes dos elementos no PDF e no preview, então a prévia não mente sobre a impressão. Branco continua sendo o padrão e não gera retângulo, para não gastar tinta.

**Conclusão:** o autor completa o fluxo em etapas, escolhe qualquer dobra do catálogo, recebe um PDF que, impresso e dobrado, sai na ordem correta e com o texto sempre dentro da caixa.

---

## Expansão em três eixos

As três fases seguintes ampliam o produto em eixos independentes: **imagem**, **conta e biblioteca** e **layout livre**. A independência é real e vale a pena preservá-la — cada eixo pode entrar sozinho, e a ordem entre eles é uma escolha de produto, não uma imposição técnica.

Dois deles, porém, compartilham uma **fundação**: imagem e layout livre precisam de uma representação de página que aceite elementos posicionados, e não só quatro campos de texto empilhados. Essa fundação é a tarefa 9.1, pré-requisito de 7.2 em diante e de 9.2 em diante. Ela aparece na Fase 9 por afinidade de assunto, mas precisa ser feita antes das outras duas. A Fase 8 não depende dela.

Esforço: **P** = até um dia, **M** = dois a quatro dias, **G** = uma semana ou mais. É estimativa de implementação, sem contar revisão e impressão de teste.

## Fase 7 — Imagem

Objetivo: o autor coloca uma imagem na página, redimensiona mantendo a proporção e escolhe o enquadramento, sem deformar.

A intenção declarada é **escala uniforme**: as alças redimensionam o retângulo inteiro mantendo a razão de aspecto, nunca um lado isolado. Esticar a imagem num eixo só é justamente o que a deforma — é o comportamento a evitar, não a oferecer. O recorte (o que fica visível) é uma operação separada da escala, e por isso aparece como tarefa própria (7.5).

| Item | Issue | Esforço | Depende de | Entrega |
|---|---|---|---|---|
| 7.1 Modelo de imagem no domínio — feito | [#46](https://github.com/Geracao-Zine/geracao-zine/issues/46) | P | — | `PageImage` com `assetId`, tamanho natural, escala, deslocamento e retângulo de recorte. Normalização de JSON salvo, como já acontece com `PageFields`. |
| 7.2 Imagem no PDF a partir de um arquivo local — feito | [#47](https://github.com/Geracao-Zine/geracao-zine/issues/47) | P | 9.1 | `pdf-lib` embute PNG e JPEG (`embedPng`, `embedJpg`). Desenho no painel respeitando a proporção. Cobre o caso de uma imagem fixa de teste, sem upload. |
| 7.3 Upload e armazenamento — aberta (decisão de infraestrutura) | [#49](https://github.com/Geracao-Zine/geracao-zine/issues/49) | M | 7.1 | Receber o arquivo, validar tipo e tamanho, gravar e servir. Exige decisão de infraestrutura: volume Docker com backup, ou storage S3-compatível. Ver "Decisões pendentes". |
| 7.4 Redimensionar com proporção travada — aberta (depende de 7.3) | [#50](https://github.com/Geracao-Zine/geracao-zine/issues/50) | M | 7.2, 7.3 | Alças nos cantos e nas bordas que mudam a escala uniformemente. Um botão "livre" permite destravar, com aviso de deformação. |
| 7.5 Enquadramento (recorte) — aberta (depende de 7.4) | [#51](https://github.com/Geracao-Zine/geracao-zine/issues/51) | M | 7.4 | Mover a imagem dentro da moldura sem mudar a moldura, e cortar o excedente. É o que o Canva chama de *crop*. |
| 7.6 Imagem de capa — feito | [#48](https://github.com/Geracao-Zine/geracao-zine/issues/48) | P | 7.2 | A capa ganha uma imagem de fundo opcional, com o texto por cima. |
| 7.7 Aviso de resolução para impressão — próxima (next-up) | [#52](https://github.com/Geracao-Zine/geracao-zine/issues/52) | P | 7.2 | Comparar os pixels disponíveis com o tamanho impresso e avisar abaixo de 300 dpi. É o aviso que evita a impressão borrada. |
| 7.8 Limites e recomposição — aberta (depende de 7.3) | [#53](https://github.com/Geracao-Zine/geracao-zine/issues/53) | P | 7.3 | Tamanho máximo por arquivo, limite de imagens por zine e recomposição de imagem grande antes de gravar. |
| 7.9 Texto alternativo — pronta por dependência | [#54](https://github.com/Geracao-Zine/geracao-zine/issues/54) | P | 7.1 | Campo de descrição, usado no PDF acessível e no preview. |

Ordem restante: 7.7 (#52) → 7.3 (#49) → 7.4 (#50) → 7.5 (#51) → 7.8 (#53) → 7.9 (#54). A 7.7 é a próxima da fila e já está liberada; a 7.3 depende da decisão de armazenamento.

Riscos: `pdf-lib` embute PNG e JPEG, mas **não** SVG nem WebP — converter no cliente ou recusar o formato. Imagem grande embutida infla o PDF: precisa de recomposição e de um teto de resolução, senão o download passa de dezenas de megabytes.

**Conclusão:** o autor envia uma foto, posiciona na capa e numa página, redimensiona sem deformar, recorta o enquadramento e recebe um PDF impresso com a imagem nítida — sem nenhuma imagem esticada em um eixo só.

## Fase 8 — Conta e biblioteca

Objetivo: quem entra com Google guarda seus zines na conta, marca o que é público e reaproveita o zine de outra pessoa.

O rascunho local continua existindo, mas quem entra com Google passa a ter o zine na conta, escolhe se ele é público e reencontra o que é seu em "Meus zines"; a biblioteca mostra o que os outros publicaram.

| Item | Issue | Esforço | Depende de | Entrega |
|---|---|---|---|---|
| 8.1 Modelo `Zine` no schema — feito | [#45](https://github.com/Geracao-Zine/geracao-zine/issues/45) | P | — | `ownerId`, `title`, `visibility` (`private`/`public`), `content` em JSON, `createdAt`/`updatedAt`, slug curto. Migration e teste de schema. |
| 8.2 API de zines com sessão — feito | [#55](https://github.com/Geracao-Zine/geracao-zine/issues/55) | M | 8.1 | `POST`, `GET`, `PATCH`, `DELETE` em `/api/zines`, sempre filtrando por `ownerId` da sessão. Sem sessão, 401. |
| 8.3 Salvar na conta — feito | [#56](https://github.com/Geracao-Zine/geracao-zine/issues/56) | M | 8.2 | Botão explícito "Salvar na conta" e salvamento automático para quem está logado. Anônimo continua em `localStorage`. |
| 8.4 Migrar o rascunho local no primeiro login — pronta por dependência | [#59](https://github.com/Geracao-Zine/geracao-zine/issues/59) | P | 8.3 | Ao entrar, oferecer levar o rascunho de `localStorage` para a conta. Sem isso o autor perde o que escreveu antes de criar conta. |
| 8.5 Meus zines — feito | feito | M | 8.2 | Lista com título, data, dobra e miniatura; abrir e excluir com confirmação. Duplicar fica adiado para revisão póstuma. |
| 8.6 Biblioteca pública — feito | [#60](https://github.com/Geracao-Zine/geracao-zine/issues/60) | M | 8.1 | A home lista os zines `public` de outros autores, com busca por título/autor, filtro por dobra, miniatura e estado vazio. `/Library` redireciona para `/#biblioteca`. |
| 8.7 Alternar público e privado — feito | [#58](https://github.com/Geracao-Zine/geracao-zine/issues/58) | P | 8.3 | Interruptor no editor e na lista. Privado é o padrão; publicar é ação explícita. |
| 8.8 Reaproveitar o zine de outra pessoa — bloqueada por decisão de modelo | [#61](https://github.com/Geracao-Zine/geracao-zine/issues/61) | P | 8.5, 8.6 | "Usar como base": copia o conteúdo para um zine novo do usuário, com atribuição ao autor original. Nunca edita o original. Travada: `Zine` não tem campo para guardar de qual zine a cópia veio, e escolher entre coluna `sourceZineId`, campo em `content` ou crédito textual é decisão de schema. |
| 8.9 Cota, moderação e remoção — aberta (decisão pendente) | [#63](https://github.com/Geracao-Zine/geracao-zine/issues/63) | M | 8.6 | Limite de zines e de armazenamento por conta, denúncia de conteúdo público e remoção pelo dono do espaço. |
| 8.10 Página de um zine público — metadados entregues, botão travado | [#62](https://github.com/Geracao-Zine/geracao-zine/issues/62) | P | 8.6 | A rota `/Library/[id]`, o 404 de zine privado e o `generateMetadata` (layout do segmento, `src/lib/zines/share.ts`) estão entregues e a issue foi fechada. O botão de reaproveitar é a 8.8, que está bloqueada. |

Ordem restante: 8.4 (#59) → 8.9 (#63). A 8.8 (#61) e a 8.10 (#62) saíram da fila: a #62 foi entregue e a #61 espera decisão de schema sobre a atribuição da cópia. A 8.9 continua travada pela decisão sobre conteúdo público.

Riscos: conteúdo público é conteúdo de terceiros — precisa de regra de remoção e de termos antes de abrir, não depois. E `content` em JSON livre dificulta migração futura; versionar o JSON desde o início (como já é feito com `DRAFT_VERSION`) custa pouco agora e muito depois.

**Conclusão:** quem entra com Google acha os próprios zines em qualquer navegador e marca um como público; outra pessoa abre o zine pela rota própria, com metadados de compartilhamento. Partir do zine alheio para criar o seu fica para quando a atribuição tiver onde morar no schema (8.8, bloqueada) — sem que ninguém edite o zine alheio.

## Fase 9 — Layout livre por componentes

Objetivo: o autor monta a página como no Canva — arrasta blocos de título, texto, imagem, traço e arquivo para qualquer posição, redimensiona, e escolhe entre partir de um template pronto ou de uma página em branco. As dobras continuam as mesmas: mudam os elementos dentro do painel, não a imposição.

A fundação já foi feita: `PanelLayout` aceita elementos em coordenadas absolutas, e o layout algorítmico passou a produzir essa representação. O que falta é a camada de produto em cima dela.

| Item | Issue | Esforço | Depende de | Entrega |
|---|---|---|---|---|
| 9.1 Representação de página posicionada — feito | [#44](https://github.com/Geracao-Zine/geracao-zine/issues/44) | M | — | Um `PanelLayout` com elementos em coordenadas absolutas (tipo, retângulo, conteúdo, ordem). O layout algorítmico atual passa a **produzir** essa representação. Nenhuma mudança visível: é refatoração com a suíte atual como rede. |
| 9.2 Componentes de texto e título — feito | [#64](https://github.com/Geracao-Zine/geracao-zine/issues/64) | P | 9.1 | Bloco de título e bloco de texto posicionáveis, com fonte, corpo, cor e alinhamento próprios. |
| 9.3 Renderizador de elementos no PDF e no preview — feito | [#65](https://github.com/Geracao-Zine/geracao-zine/issues/65) | M | 9.1 | O mesmo `PanelLayout` alimenta `pdf-lib` e o SVG do preview, mantendo a paridade que já existe hoje. |
| 9.4 Selecionar, arrastar e redimensionar — feito | [#66](https://github.com/Geracao-Zine/geracao-zine/issues/66) | G | 9.3 | Canvas com seleção, arraste e alças. Encaixe nas margens e no centro do painel, guias de alinhamento. |
| 9.5 Ordem de empilhamento — feito | [#67](https://github.com/Geracao-Zine/geracao-zine/issues/67) | P | 9.4 | Trazer para frente, enviar para trás, travar elemento. |
| 9.6 Templates prontos como layout inicial — pronta por dependência | [#70](https://github.com/Geracao-Zine/geracao-zine/issues/70) | M | 9.1 | As doze dobras continuam funcionando; cada uma ganha um layout de exemplo que o autor pode editar depois de aplicar. |
| 9.7 Página em branco — feito | [#68](https://github.com/Geracao-Zine/geracao-zine/issues/68) | P | 9.4 | Começar sem nada e adicionar blocos. |
| 9.8 Componente de imagem no canvas — aberta (depende de 7.3) | [#71](https://github.com/Geracao-Zine/geracao-zine/issues/71) | M | 9.4, 7.2 | Reaproveita 7.1 a 7.5 dentro do editor livre. |
| 9.9 Componente de traço e arco — feito | [#69](https://github.com/Geracao-Zine/geracao-zine/issues/69) | P | 9.3 | Linha, retângulo e arco com espessura e cor. Serve de divisória e de moldura. |
| 9.10 Componente de arquivo — aberta (decisão pendente) | [#74](https://github.com/Geracao-Zine/geracao-zine/issues/74) | M | 9.3 | Ver "Decisões pendentes": no papel, arquivo anexado não existe. A entrega imprimível é um QR code com link; o anexo real só faz sentido no PDF lido na tela. |
| 9.11 Avisos de área segura e sobreposição — pronta por dependência | [#72](https://github.com/Geracao-Zine/geracao-zine/issues/72) | M | 9.4 | Elemento fora da margem de segurança ou texto que estoura o bloco viram pendência na revisão, no mesmo `draftIssues` de hoje. |
| 9.12 Persistir e versionar o layout — pronta por dependência | [#73](https://github.com/Geracao-Zine/geracao-zine/issues/73) | M | 9.1, 8.1 | O layout personalizado entra no JSON do rascunho e do zine, com versão de schema. |
| 9.13 Biblioteca de blocos do usuário — pronta por dependência | [#75](https://github.com/Geracao-Zine/geracao-zine/issues/75) | G | 9.2, 8.3 | Salvar um bloco composto e reutilizar em outro zine. Depende da conta da Fase 8. |
| 9.14 Cor de fundo da página | feito (fora da numeração) | P | 9.12 | Fundo escolhido num disco de cores, com **branco como padrão** por ser o que a impressão entrega sem tinta. A cor vale para todo o zine e cada página pode sobrescrever; o valor entra no JSON do rascunho e do zine. O `PanelLayout` carrega o fundo e o retângulo é desenhado antes dos elementos, tanto no preview quanto no PDF, então o verso espelhado herda a mesma cor sem tratamento especial. |

Ordem restante: 9.6 → 9.11 → 9.12 → 9.8 (depois de 7.3) → 9.10 (decisão) → 9.13. As dependências de 9.6, 9.11, 9.12 e 9.13 já foram entregues; a label `blocked` dessas issues foi removida na reauditoria de 19/11/2026.

Riscos: 9.1 é a tarefa de maior risco do roadmap inteiro, porque mexe no motor que hoje garante a paridade entre preview e PDF. Ela precisa entrar sozinha, com comportamento idêntico e sem nenhuma funcionalidade nova junto. 9.4 é a maior em esforço e a que mais muda de ideia durante a execução — convém prototipar antes de fechar escopo.

**Conclusão:** o autor escolhe entre partir de um template pronto ou de uma página em branco, adiciona blocos de título, texto, imagem, traço e arquivo, posiciona e redimensiona livremente, e o PDF sai igual ao que estava na tela — nas doze dobras, sem exceção.

### Decisões pendentes

Três decisões travam itens específicos e não devem ser tomadas por quem implementa sozinho:

1. **Onde ficam os bytes das imagens** (7.3): volume Docker com backup, ou storage S3-compatível. Volume é mais simples e mais frágil — some junto com a VPS. S3-compatível custa configuração e uma dependência nova.
2. **O que "arquivo" significa impresso** (9.10): anexo de PDF não sobrevive ao papel. A saída honesta é QR code com link no impresso e anexo no PDF digital, deixando claro para o autor que são coisas diferentes.
3. **Conteúdo público e responsabilidade** (8.9): abrir a biblioteca pública sem regra de remoção e sem termo de uso cria obrigação jurídica que o projeto ainda não tem.

### Ordem entre os eixos

A fundação (9.1) foi feita primeiro, sozinha. Depois, a ordem recomendada segue sendo **8 → 7 → 9**, e não a ordem numérica:

- A Fase 8 resolveu o problema que mais doía: perder o zine ao trocar de navegador. Ela não dependia de 9.1.
- A Fase 7 entrega valor visível com pouco risco agora que a fundação está pronta.
- O resto da Fase 9 é o maior esforço e o mais aberto a mudança de escopo; entrar por último evita refazer interface sobre um modelo que ainda vai mudar.

---

## Fase 10 — Perfil do autor

Objetivo: cada autor tem um endereço próprio, com o que publicou. Quem é dono edita o perfil; os demais só leem.

O primeiro passo já está no código: `/Perfil/[id]` mostra avatar, nome e os zines públicos, e a tag `@autor` do card leva para lá. É uma vitrine, não uma rede social — o que falta é o autor poder mexer no que aparece.

### O que já existe

- `GET /api/autores/[id]` responde por uuid **ou** `@handle` e devolve `{ autor: { id, name, avatarUrl, username, bio, profilePublic, zines }, eu }`. Sem sessão também responde; `eu` vem da sessão, nunca do cliente.
- `author.id` sai na API de zines (dentro de `author`, não como `ownerId` de topo) — é o que dá à tag um endereço. `author.username` acompanha, e a tag prefere o handle.
- `GET` e `PATCH /api/autores/eu` são as rotas do dono. O id vem sempre da sessão: a rota não tem `[id]`, então não há como apontar para outra conta.
- `/Perfil/editar` é o formulário: nome de exibição, `@`, bio e o interruptor de perfil público.

### Itens

| Item | Esforço | Depende de | Entrega |
|---|---|---|---|
| 10.1 Editar perfil (dono) | feito | — | Rota `/Perfil/editar` e `PATCH /api/autores/eu`. Só o dono da sessão edita o próprio perfil; id na URL nunca decide permissão. Campos: nome de exibição, bio curta. O avatar segue o do Google (10.2 continua aberto). |
| 10.2 Upload de avatar — aberta (depende de 7.3) | M | 7.3 | Reaproveita a decisão de onde ficam os bytes das imagens. Sem isso, só resta colar uma URL — que é o que a conta do Google já entrega. |
| 10.3 Handle público (`@nome`) | feito | 10.1 | Coluna `username` única no `User`, com regra de formato e lista de reservados. `/Perfil/@handle` funciona e o `/Perfil/<uuid>` continua valendo, sem redirecionamento: os dois resolvem o mesmo perfil, então link antigo não quebra. |
| 10.4 Bio e links — aberta | P | 10.1 | Texto curto com limite e links (site, rede social) com validação de esquema. A bio entrou em 10.1 com limite de tamanho; os links continuam pendentes. |
| 10.5 Perfil desligado | feito | 10.1 | Interruptor "não quero perfil público". Desligado, `/Perfil/<id>` responde 404 para terceiros e a tag do card volta a ser texto — não some o zine, some o perfil. O dono continua vendo o próprio. |
| 10.6 Zines privados no próprio perfil | feito | 10.1 | O dono vê os próprios rascunhos na sua visita; os demais continuam vendo só os públicos. Quem decide é a sessão, nunca um parâmetro da URL. |
| 10.7 Ordem e destaque — aberta | P | 10.6 | O autor escolhe o que fica no topo. Sem isso, o perfil ordena por `updatedAt` e um rascunho mexido hoje sobe por cima da obra acabada. |
| 10.8 Moderação do perfil — aberta (depende de 8.9 e 10.4) | M | 8.9, 10.4 | Denúncia de bio e avatar, remoção pelo dono do espaço. Mesma obrigação que 8.9 cria para zine público, agora sobre texto de perfil. |

### Decisões tomadas na implementação

1. **Handle ou uuid na URL** (10.3): os dois. O handle é o endereço curto e é o que a tag usa quando existe; o uuid continua respondendo para não quebrar link já divulgado. Não há redirecionamento porque não há endereço canônico a impor — quem não escolheu handle não pode ficar sem link.
2. **Perfil desligado some com o quê** (10.5): só o perfil. O crédito de autoria nos zines permanece com nome e foto; tiram-se apenas `id` e `username` do `author`, e é isso que faz a tag voltar a ser texto.
3. **Onde mora o nome escolhido** (10.1): em `displayName`, e não em `name`. O login do Google sobrescreve `name` e `avatarUrl` a cada entrada — gravar a escolha em `name` faria o próximo login apagá-la. `profilePublic` segue a mesma lógica: a privacidade escolhida não é do Google.

Situação atual: 10.1, 10.3, 10.5 e 10.6 estão entregues. As próximas independentes do perfil são 10.4 (links) e 10.7 (destaque); 10.2 depende do upload de imagens (7.3) e 10.8 depende da moderação (8.9).

### Riscos

- O perfil é a primeira página do produto que mostra texto escrito por usuário sem ser conteúdo de zine. Isso traz moderação, e moderação traz termo de uso — a mesma dívida da 8.9, não uma nova.
- `PATCH` de perfil precisa derivar o dono da sessão, como a API de zines já faz. Um `id` no corpo ou na URL que decida permissão é a falha clássica aqui.
- Handle é decisão difícil de desfazer: mudar depois quebra link já compartilhado. Se for fazer, fazer antes de divulgar a rota.

**Conclusão:** o autor tem uma página própria com o que publicou, consegue mudar como o nome e a foto aparecem, e quem chega pela tag `@` vê a mesma vitrine — sem poder editar nada.

---

## Backlog contínuo

- [x] Testes automatizados do motor de diagramação (quebra de linha, ajuste de fonte, imposição por dobra). Feito: mais de 850 testes no CI com Postgres, incluindo `templates`, `folds`, `print-marks`, `print-mode`, `panel-layout`, `font-fit` e `preview-parity`.
- [x] CI no GitHub Actions: lint, typecheck e testes em cada PR, com Postgres de serviço; na `master` também publica a imagem no GHCR e dispara o Coolify. Feito em `.github/workflows/deploy.yml`.
- [x] `AGENTS.md` com as convenções do projeto para contribuições assistidas. Feito: o arquivo reúne arquitetura, comandos, regras de teste com Postgres, convenções de produto e o registro da chave Pix pública.
- [x] Biblioteca com zines reais publicados. Feito em #60: a home lista zines públicos de outros autores, com busca e filtro por dobra.
- [x] Página de apoio com meios de contribuição. Feito: Pix e Apoia.se, com transparência de custos.
- [ ] Internacionalização, se houver demanda.
- [ ] Acessibilidade auditada com leitor de tela. O texto alternativo das imagens (7.9, issue #54) é pré-requisito.
- [x] Debounce na gravação do rascunho (era 4.5): `localStorage` grava a cada 250 ms e a conta a cada 800 ms, com liberação ao sair ou esconder a aba.

### Apoio financeiro

O apoio precisa ser fácil de encontrar, barato de operar e transparente sobre
taxas. A ordem abaixo é intencional: primeiro o canal imediato, depois o
recorrente, depois a campanha e, por último, o complemento internacional.

- [x] **URGENTE: Pix na página `/Support`.** Feito: chave no CPF do
      mantenedor, nome do titular, Banco do Brasil, botão de copiar e aviso de
      que é apoio voluntário. O Pix não cobra taxa da plataforma; eventual
      tarifa do banco fica na conta receptora.
- [ ] **URGENTE: Apoia.se.** A `/Support` já aponta para
      `https://apoia.se/geracaozine`, com aviso de perfil em criação. Falta criar
      o perfil real, confirmar a URL e trocar `emCriacao` para `false` em
      `src/lib/apoio.ts`.
- [ ] **URGENTE: comparar Apoia.se e Benfeitoria.** Se a taxa do Apoia.se pesar,
      comparar taxa, repasse, prazo, público e esforço de operação antes de
      fechar o canal recorrente. O Apoia.se é o primeiro teste por ser mais
      conhecido entre criadores independentes; a Benfeitoria entra como
      alternativa de perfil cultural e social.
- [ ] **PRÓXIMO: campanha com meta e prazo (Catarse ou Benfeitoria).** Escolher
      um marco concreto, como “editor livre estilo Canva” ou “imagem na página”,
      e definir meta, prazo, orçamento e recompensas. Campanha com meta converte
      melhor do que pedido genérico, mas só começa depois de Pix e Apoia.se no
      ar.
- [ ] **COMPLEMENTO: GitHub Sponsors ou Open Collective.** Avaliar para
      desenvolvedores do exterior que chegam pelo repositório. Exige perfil
      fiscal, critérios de repasse e alguém para responder às doações.
- [x] **Transparência de custos na `/Support`.** Feito: o que o apoio cobre
      (hospedagem, banco de dados, domínio, manutenção e novas funcionalidades),
      taxas de Pix, Apoia.se e campanhas, e o compromisso de publicar o resumo
      mensal quando os custos fecharem.

### Pendências jurídicas para o MVP

- [ ] Revisar os Termos de Uso e a Política de Privacidade com profissional jurídico antes do lançamento oficial.
- [ ] **Busca de anterioridade oficial da marca.** Consultar o INPI para “GERAÇÃO ZINE” (nominativa e mista), variantes com e sem acento e classes 09, 16, 41 e 42 antes de decidir o registro. A consulta preliminar de 01/12/2026 não encontrou o nome exato, mas há marcas ativas com “ZINE” nas classes 16 e 35 e um pedido pendente na classe 41. Ver [MARCA.md](./MARCA.md).
- [ ] **Brainstorm de marca que pode alterar `MARCA.md`.** Decidir nome definitivo, identidade visual, titularidade e estratégia de registro (nominativa, mista ou ambas). Se o nome ou o logotipo mudarem, atualizar `MARCA.md`, os ativos em `src/assets/`, o README e o AGENTS. O brainstorm deve acontecer antes da divulgação oficial e depois da busca de anterioridade.
- [ ] Confirmar com jurídico/contábil os prazos de retenção adotados na Política: até 30 dias para dados da conta após exclusão e até 12 meses para mensagens de contato.

## Convenções de código

- TypeScript estrito, sem `any`, com tipos de retorno explícitos em funções exportadas.
- Ponto e vírgula ao final de cada linha de comando.
- Uma responsabilidade por arquivo; regra de negócio não mora em componente de tela.
- Constantes de diagramação em um único módulo; nenhum número mágico espalhado.
- Nomes descritivos em português para domínio do produto, inglês para infraestrutura e API.

## Definition of Done

Uma tarefa só é considerada concluída quando:

1. `npm run lint`, `npm run typecheck` e `npm run build` passam.
2. O comportamento foi verificado manualmente no fluxo real.
3. Não introduz `any`, `console.log` ou número mágico novo.
4. Quando afeta diagramação, foi validada com impressão física.
5. Este roadmap foi atualizado.

## Issues no GitHub

Cada tarefa abaixo existe como issue no repositório, agrupada por milestone de fase. As issues são a fonte de verdade do andamento; este documento explica o **porquê** de cada fase e da ordem.

### Como funciona a automação

O label `openhands` marca a issue para ser capturada e processada automaticamente: ao ser aplicado, o OpenHands comenta na issue, cria uma branch, implementa e abre o pull request.

Alternativa: um comentário começando com `@openhands` na issue ou no PR também dispara o trabalho, com o mesmo efeito. Serve para retomar uma issue depois de um PR malsucedido, sem mexer nos labels.

O label `blocked` significa que a issue ainda não deve ser capturada, porque depende de outra ser mergeada primeiro. Quando a dependência entra na `master`, remova `blocked` e adicione `openhands`.

O label `next-up` marca a issue que já está liberada por dependência, mas ainda não foi armada. Serve de fila: a issue está pronta para receber `openhands` na ordem indicada abaixo, sem que ninguém precise recalcular o grafo. Trocar `next-up` por `openhands` é o único passo necessário para iniciar o trabalho.

Para pedir uma segunda tentativa em uma issue já processada, remova e reaplique o label: isso abre uma nova branch e um novo PR, sem sobrescrever o anterior.

### Estado das issues

| Fase | Issues | Situação |
|---|---|---|
| 1 — Node e dependências | #3, #4, #5, #6 | fase concluída: #3, #4, #5 e #6 entregues |
| 2 — Docker e VPS | #7, #8, #9 | fase concluída: #7, #8 e #9 entregues; 2.6 (GHCR) entregue fora da numeração |
| 3 — Bugs | #10, #11, #12, #13, #14, #15, #16 | #10 a #16 entregues; restam 3.10 e 3.11 |
| 4 — Otimização | #17, #18 | #17 entregue; #18 fechada (o problema não existia); 4.5 (debounce) entregue; resta 4.6 (Lighthouse) |
| 5 — Padronização | #19, #20, #21 | #19, #20 e #21 entregues; restam 5.7 e 5.8 |
| 6 — Fluxo e diagramação | #22 a #29 | #22 a #29 entregues; restam 6.2.5 (hifenização), 6.3.6 e 6.4.7 |
| 7 — Imagem | #46 a #54 | #46, #47 e #48 entregues; #52 é a próxima (next-up); #49, #50, #51 e #53 bloqueadas por #49; #54 liberada |
| 8 — Conta e biblioteca | #45, #55 a #63 | #45, #55, #56, #57, #58, #60 e #62 entregues; #59 liberada; #61 bloqueada por decisão de schema; #63 travada por decisão |
| 9 — Layout livre | #44, #64 a #75 | #44, #64, #65, #66, #67, #68 e #69 entregues; 9.14 (cor de fundo) entregue fora da numeração; #70 a #75 abertas |
| 10 — Perfil do autor | 10.1 a 10.8 | 10.1, 10.3, 10.5 e 10.6 entregues; 10.2, 10.4, 10.7 e 10.8 abertas |

Fechadas: #3 (lint), #4 (versão do Node), #5 (dependências e audit), #6 (`jspdf` removido), #7 (Dockerfile multi-stage), #8 (docker-compose e `.env.example`), #9 (deploy em VPS), #10 (navbar), #11 (modelo de dados do editor), #12 (quebra de palavra no PDF), #13 (imports mortos), #14 (data da capa), #15 (fonte do PDF), #16 (navbar e fonte do body), #17 (pdf-lib dinâmica), #18 (memoização — premissa inválida), #19 (regras de lint), #20 (camadas), #21 (constantes de diagramação), #22 (fluxo em etapas), #23 (modelo de página), #24 (auto-ajuste de fonte), #25 (templates T1 a T4), #26 (minizine e grampeado), #27 (trifold, Z, acordeão, gatefold e 16 páginas), #28 (frente e verso espelhado), #29 (marcas e margem de segurança), #44 (representação de página posicionada), #45 (modelo `Zine`), #46 (modelo de imagem), #47 (imagem no PDF), #48 (imagem de capa), #55 (API de zines), #56 (salvar na conta), #57 (meus zines), #58 (público/privado), #60 (biblioteca pública com busca e filtro por dobra), #64 (blocos de texto posicionáveis), #65 (renderizador), #66 (canvas), #67 (ordem e trava), #68 (página em branco), #69 (formas).

### Fila de execução

**Próxima: #52 (7.7), aviso de resolução insuficiente para impressão.** É a única issue aberta sem `blocked` e com `next-up`.

| Ordem | Issue | Item | Dependência |
|---|---|---|---|
| 1 | [#52](https://github.com/Geracao-Zine/geracao-zine/issues/52) | 7.7 aviso de DPI | 7.2 entregue |
| 2 | [#59](https://github.com/Geracao-Zine/geracao-zine/issues/59) | 8.4 migrar rascunho | 8.3 entregue |
| 3 | [#54](https://github.com/Geracao-Zine/geracao-zine/issues/54) | 7.9 texto alternativo | 7.1 entregue |
| 4 | [#70](https://github.com/Geracao-Zine/geracao-zine/issues/70) | 9.6 templates prontos | 9.1 entregue |
| 5 | [#72](https://github.com/Geracao-Zine/geracao-zine/issues/72) | 9.11 área segura | 9.4 entregue |
| 6 | [#73](https://github.com/Geracao-Zine/geracao-zine/issues/73) | 9.12 persistir layout | 9.1 e 8.1 entregues |
| 7 | [#75](https://github.com/Geracao-Zine/geracao-zine/issues/75) | 9.13 blocos reutilizáveis | 9.2 e 8.3 entregues |

Fora da fila por decisão: #49 (armazenamento de imagens), #50, #51, #53 e #71 (dependem de #49), #63 (moderação), #74 (arquivo impresso) e #61 (reaproveitar — bloqueada por decisão de schema). As issues #54, #70, #72, #73 e #75 também já têm a dependência entregue e estão liberadas desde a reauditoria de 19/11/2026; ao assumir, adicionar `openhands`.

**Histórico da fila anterior.** A fila anterior foi #8 → #6 → #21 → #19 → #9. A #16 veio antes porque só tocava `layout.tsx`, `globals.css` e a navbar. A #14 veio depois da #20 porque mexia em três camadas. A #21 veio depois da #20 para usar o `src/domain` já separado. A #19 ficou por último porque reformataria arquivos que as anteriores escrevem. A #22 veio depois porque era funcionalidade grande e precisava do modelo de data e capa estável; foi entregue pelo PR #36.

### Grafo de dependências

```
ENTREGUES
  fases 1 a 6: #3 ... #29
  #44 9.1 ──> #64 9.2 ──> #65 9.3 ──┬─> #66 9.4 ──┬─> #67 9.5
                                     │             ├─> #68 9.7
                                     │             └─> #72 9.11
                                     └─> #69 9.9
  #45 8.1 ──> #55 8.2 ──┬─> #56 8.3 ──> #58 8.7
                        └─> #57 8.5
  #46 7.1 ──> #47 7.2 ──> #48 7.6
  #60 8.6 biblioteca publica
  #62 8.10 pagina publica (metadados; o botao de reaproveitar segue na #61)
  #44 + #45 ──> #73 9.12 (pronta)
  #64 + #56 ──> #75 9.13 (pronta)
  9.14 cor de fundo

PRONTAS (dependencia entregue; label pode estar desatualizada)
  #52 7.7 aviso de dpi (7.2)
  #54 7.9 texto alternativo (7.1)
  #59 8.4 migrar rascunho (8.3)
  #70 9.6 templates prontos (9.1)
  #72 9.11 area segura (9.4)
  #73 9.12 persistir layout (9.1 + 8.1)
  #75 9.13 blocos reutilizaveis (9.2 + 8.3)

BLOQUEADAS
  #49 7.3 upload (decisao de infraestrutura)
    ├─> #50 7.4 escala ──> #51 7.5 recorte
    ├─> #53 7.8 limites
    ├─> #71 9.8 imagem no canvas
    └─> 10.2 avatar
  #61 8.8 reaproveitar (decisao de schema: onde mora a atribuicao)
  #63 8.9 moderacao (decisao de conteudo publico)
  #74 9.10 arquivo (decisao sobre arquivo impresso)
```

### Ordem prática de trabalho

1. **Próxima:** #52 (7.7), a única com `next-up`.
2. **Fase 6 encerrada:** #22 a #29 entregues. Restam nela 6.3.6 (validação com impressão física) e 6.4.7 (girar a folha). A 6.4.4 foi feita fora do fluxo: `zineFileName` em `src/lib/zine-file-name.ts`, coberta por `tests/zine-file-name.test.mjs`.
3. **Fases 7 a 10 abertas:** a Fase 7 tem 6 issues abertas, a Fase 8 tem 3 (#59, #61 e #63), a Fase 9 tem 6 e a Fase 10 tem 4 itens sem issue. As dependências já entregues estão marcadas como "prontas" acima; as demais esperam decisão ou outra issue.
4. **Fundação entregue:** 9.1, 9.2, 9.3, 9.4, 9.5, 9.7, 9.9 e 9.14 já estão no código. O próximo trabalho de layout é 9.6 ou 9.11, não mais a fundação.

### Por que a fundação veio antes, mesmo não sendo o pedido mais visível

Quando os três eixos foram abertos, eles pareciam três pedidos independentes — e, em termos de produto, eram. Em termos de código, não: uma página era `{ title, subtitle, date, body }`, e `layoutPanel` transformava esses quatro campos em linhas posicionadas por um algoritmo fixo. Não existia a noção de "um bloco nesta coordenada".

Imagem precisava disso (7.1 descreve posição e escala). O editor livre precisava disso de forma ainda mais direta (9.2 em diante). Sem a representação posicionada, cada eixo inventaria a sua própria estrutura de página e os três convergiriam depois por reescrita — o caminho mais caro possível. A fundação foi entregue em #44 e virou a base de 7.2 e de 9.2 em diante.

A conta e a biblioteca (Fase 8) foram a exceção: guardavam o que já existia e andaram em paralelo à fundação. Foi o eixo que resolveu a dor mais imediata, que era perder o zine ao trocar de navegador.
