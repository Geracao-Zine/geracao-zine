# Marca — Geração Zine

Documento vivo sobre o nome, a identidade visual, os ativos digitais e a
estratégia de registro da marca. A engenharia reversa abaixo foi feita a partir
do que já existe no repositório e no produto em produção; ela **não é parecer
jurídico** e não substitui uma busca oficial no INPI nem a análise de um
profissional de propriedade industrial.

> Status: documento inicial, aberto a mudanças. Existe um brainstorm pendente no
> [ROADMAP.md](./ROADMAP.md) que pode alterar nome, logotipo, paleta e estratégia
> de registro. Até essa decisão, “Geração Zine” é o nome de trabalho do produto,
> não uma marca registrada.

## 1. Resumo executivo

- **Nome de exibição:** Geração Zine.
- **Posicionamento:** plataforma web para criadores independentes transformarem
  poesias e textos autorais em zines imprimíveis, com PDF diagramado conforme a
  dobra escolhida.
- **Identidade visual:** letreiramento de rua/graffiti, com “GERAÇÃO” em branco,
  “ZINE” em rosa, splats pretos, bloco rosa, estrelas e respingos de tinta.
  O board de marca consolidou a paleta em rosa, laranja, creme, tinta e grafite,
  e o slogan “publique antes que passe”.
- **Slogan:** “publique antes que passe”, aplicado na home como linha de
  assinatura acima do título.
- **Força do nome:** “Geração” e “Zine” são palavras comuns do português e do
  universo editorial. A combinação é evocativa, mas tem baixa distintividade
  intrínseca. O conjunto visual é o ativo mais distintivo hoje.
- **Busca preliminar:** não foi encontrado registro exato de “GERAÇÃO ZINE” no
  INPI em 01/12/2026. Existem, porém, marcas ativas com “ZINE” nas classes 16 e
  35, além de um pedido pendente na classe 41. A palavra isolada “GERAÇÃO” tem
  vários registros em vigor em outros segmentos.
- **Recomendação preliminar:** não decidir o registro só pelo nome. Fazer busca
  oficial, decidir titularidade e considerar registrar o conjunto **nominativo +
  misto**, com versão monocromática do logotipo para ampliar o alcance da
  proteção.

## 2. Identidade verbal

### 2.1 Nome e variantes

| Uso | Forma | Observação |
|---|---|---|
| Nome de exibição | **Geração Zine** | Duas palavras, inicial maiúscula, acento em “Geração”. É a forma para título, site, documentos e comunicação. |
| Nome em destaque no logotipo | **GERAÇÃO ZINE** | Caixa alta e letreiramento desenhado. Não é a forma para texto corrido. |
| Identificador técnico | **geracao-zine** | Minúsculas, sem acento, com hífen. Pacote npm, imagens Docker, chave de `localStorage`, nomes de arquivo e URLs técnicas. |
| Organização no GitHub | **Geracao-Zine** | PascalCase técnico, sem acento. |
| Forma a evitar em texto público | “Geracao Zine” / “Geracao-Zine” | Sem acento, só é aceitável em URL, código, identificador ou nome de arquivo. |

A pronúncia corrente é “ge-ra-ÇÃO zi-ne”. O nome mistura a ideia de uma nova
geração de publicadores com o formato zine, sem prometer um produto jurídico ou
comercial específico.

### 2.2 Posicionamento

Mensagem central, tirada da home e do README:

> O Geração Zine é uma plataforma para criadores independentes transformarem
> pensamentos, arte e narrativas em publicações autorais.

Headline da home:

> Crie seu próprio Zine.
> Salve e compartilhe seu Zine com nossa Biblioteca Virtual.

Slogan de assinatura, definido no board de marca (`gsdfgdf.pdf`) e aplicado na
home acima do título:

> publique antes que passe

No board ele aparece em minúsculas, entre aspas tipográficas, no itálico da
Bodoni. Na interface entra em caixa alta com letras espaçadas, como linha de
assinatura — por isso é um `p`, e não o `h1` da página.

O produto se posiciona entre a cultura DIY dos zines e uma ferramenta digital
acessível. O valor não está em substituir a estética artesanal, mas em resolver a
parte chata: diagramação, imposição de páginas e PDF pronto para imprimir.

### 2.3 Público e tom

- Público principal: poetas, artistas, escritores independentes, produtores de
  zines e pessoas que querem publicar sem editora.
- Público secundário: educadores, coletivos culturais e projetos comunitários.
- Faixa etária declarada nos Termos: 18 anos ou mais; de 12 a 17 anos apenas com
  conhecimento e autorização de responsável legal.
- Tom de voz: direto, caloroso, cultural, sem jargão corporativo. A interface é
  limpa e legível; a marca gráfica é expressiva e ligada à cultura de rua.
- Palavras-chave de marca: independente, autoral, impresso, DIY, cultura, zine,
  publicação, criador.

## 3. Identidade visual

### 3.1 Logotipo

O logotipo atual tem duas versões:

- **marca reduzida:** monograma GZ em laranja, com contorno preto e separação
  branca entre as letras. É usada na navbar, no menu mobile e no favicon;
- **versão completa:** o monograma acima e o nome “Geração zine” em letras
  arredondadas laranja. É usada na home.

A versão completa tem um SVG vetorial com os caminhos em preto. Para a
interface, o SVG foi recolorido em `#E84301` e mantém o fundo transparente. A
marca reduzida está em PNG, com uma versão de fundo branco e outra transparente.
O board de marca (`gsdfgdf.pdf`) declara BLASTIMOSANS e Bodoni Bk BT, mas elas
ainda não foram aplicadas — ver a nota de licença na seção 3.3.

Imagens atuais:

- [`src/assets/logo-gz.png`](./src/assets/logo-gz.png): marca reduzida,
  1160 × 864, fundo branco.
- [`src/assets/logo_transparente.png`](./src/assets/logo_transparente.png):
  marca reduzida, 1160 × 864, fundo transparente. Usada na navbar e no menu
  mobile.
- [`src/assets/logo-geracao-zine.png`](./src/assets/logo-geracao-zine.png):
  versão completa, 678 × 876, fundo branco. Referência da arte.
- [`src/assets/logo-geracao-zine.svg`](./src/assets/logo-geracao-zine.svg):
  versão completa vetorial, 678 × 876, caminhos em preto.
- [`src/assets/logo-geracao-zine-laranja.svg`](./src/assets/logo-geracao-zine-laranja.svg):
  versão completa vetorial, 678 × 876, caminhos em `#E84301`. Usada na home.
- [`src/app/favicon.ico`](./src/app/favicon.ico): miniaturas de 16, 32, 48, 64
  e 256 px derivadas da marca transparente.

O favicon usa a marca reduzida, que continua legível em 16 px.

### 3.2 Cores

A paleta vem do board de marca (`gsdfgdf.pdf`) e está em
[`src/app/globals.css`](./src/app/globals.css). São cinco cores:

| Token | Valor | Papel |
|---|---|---|
| `--rosa` | `#F04E98` | Acento principal. |
| `--laranja` | `#F46A2E` | Acento quente. |
| `--creme` | `#F8F3EE` | Papel; fundo do tema claro. |
| `--tinta` | `#1E1B1C` | Preto do letreiramento; texto e fundo do tema escuro. |
| `--grafite` | `#352F31` | Apoio escuro, para sombras e blocos. |

O rosa e o laranja **não servem para texto pequeno**: sobre o creme dão 3,05:1 e
2,74:1. Por isso os tokens de texto e de preenchimento usam variantes
escurecidas que mantêm o matiz e passam em 4,5:1:

| Token | Claro | Escuro | Uso |
|---|---|---|---|
| `--background` | `#F8F3EE` | `#191817` | Papel; fundo profundo no tema noturno. |
| `--foreground` | `#1E1B1C` | `#F2EDE4` | Texto principal (15,5:1 no claro e 15,2:1 no escuro). |
| `--orange` | `#F46A2E` | `#F4511E` | Cor de marca. Não serve para texto pequeno. |
| `--purple` | `#A83D0C` | `#A83D0C` | Preenchimento (botão primário com texto branco, 6,29:1). Nome histórico: vale laranja. |
| `--purple-dark` | `#7C2F0E` | `#7C2F0E` | Preenchimento mais escuro (9,25:1 com branco). |
| `--accent` | `#A83D0C` | `#F49A6E` | Acento textual; clareia no escuro para manter contraste. |
| `--accent-warm` | `#A83D0C` | `#F49A6E` | Igual a `--accent`: o laranja acessível é um só. |
| `--accent-solid` | `#A83D0C` | `#A83D0C` | Fundo de balão de acento, com texto branco. |
| `--muted` | `#5A5356` | `#A39E98` | Texto de apoio. |
| `--surface` | `#FFFFFF` | `#272523` | Cartões e superfícies. |

Regra que vale manter: `--purple` e `--purple-dark` são **preenchimento**, não
texto. Aparecem em botões e faixas com texto branco por cima, então não
acompanham o tema escuro. Se clareassem junto, o branco cairia para 2,17:1.
Quem clareia no tema escuro é `--accent`.

O tema escuro usa a paleta de profundidade (`--fundo-escuro`, `--card-escuro`,
`--destaque-escuro`, `--texto-escuro`, `--secundario-escuro`) no fundo, nos
cartões, no texto e no laranja de destaque. Os acentos textuais e os
preenchimentos continuam nos tokens acessíveis acima.

**Por que `--purple` se chama `purple`.** O token nasceu roxo, quando o rosa
era a cor de destaque. Hoje vale laranja. O nome ficou para não mexer em 30
componentes de uma vez; se um dia forem renomeados, o destino natural é
`--primario`. O mesmo vale para `--purple-dark`.

Os testes em [`tests/paleta-marca.test.mjs`](./tests/paleta-marca.test.mjs)
travam os valores e os contrastes mínimos nos dois temas.

#### Paleta de profundidade (tema escuro)

A proposta mantém o laranja e aprofunda o fundo para separar papel e cartões.
Os cinco valores ficam declarados como tokens próprios e viram os tokens
semânticos no tema escuro:

| Token | Valor | Papel |
|---|---|---|
| `--fundo-escuro` | `#191817` | Fundo do tema escuro. |
| `--card-escuro` | `#272523` | Cartões e superfícies. |
| `--destaque-escuro` | `#F4511E` | Laranja de destaque. |
| `--texto-escuro` | `#F2EDE4` | Texto principal. |
| `--secundario-escuro` | `#A39E98` | Texto de apoio. |

O destaque passa em 5,10:1 sobre o fundo e em 4,39:1 sobre os cartões. Por
isso ele pinta ícones, bordas e fundos; para texto pequeno sobre cartão, o tema
continua usando `--accent` (`#F49A6E`), que passa em 7,05:1.

#### Escalas de variação (rosa e laranja)

As duas cores de acento ganharam uma escala de dez degraus, de `50` (mais
claro) a `900` (mais escuro), declarada em
[`src/app/globals.css`](./src/app/globals.css). Servem para estados de
interface — `hover`, `active`, fundos suaves, bordas — sem que cada tela invente
sua própria mistura de `opacity` ou `color-mix`.

Todos os degraus mantêm o matiz da cor de marca: 332,6° no rosa e 18,2° no
laranja. O desvio máximo aceito é de 3°, travado por teste — sem essa regra, o
rosa escuro puxa para malva e o laranja escuro para marrom.

**Rosa**

| Degrau | Valor | Contraste com o creme | Contraste com a tinta | Uso |
|---|---|---|---|---|
| `--rosa-50` | `#FBF1F6` | 1,00:1 | 15,47:1 | Fundo suave; texto no tema escuro. |
| `--rosa-100` | `#F8DDE9` | 1,15:1 | 13,44:1 | Fundo suave; texto no tema escuro. |
| `--rosa-200` | `#F6C1D9` | 1,41:1 | 11,03:1 | Fundo suave; texto no tema escuro. |
| `--rosa-300` | `#F79FC6` | 1,78:1 | 8,73:1 | Acento sobre fundo escuro (cor secundária). |
| `--rosa-400` | `#F476B0` | 2,36:1 | 6,56:1 | Acento sobre fundo escuro. |
| `--rosa-500` | `#F04E98` | 3,05:1 | 5,09:1 | Cor de marca. Fundo, nunca texto pequeno. |
| `--rosa-600` | `#E4257C` | 3,92:1 | 3,95:1 | **Zona morta** — ver nota abaixo. |
| `--rosa-700` | `#C31D69` | 5,15:1 | 3,01:1 | Texto no tema claro. |
| `--rosa-800` | `#9C1B57` | 7,03:1 | 2,20:1 | Texto no tema claro (cor secundária). |
| `--rosa-900` | `#65153A` | 11,06:1 | 1,40:1 | Texto no tema claro; ênfase forte. |

**Laranja**

| Degrau | Valor | Contraste com o creme | Contraste com a tinta | Uso |
|---|---|---|---|---|
| `--laranja-50` | `#FBF4F1` | 1,01:1 | 15,72:1 | Fundo suave; texto no tema escuro. |
| `--laranja-100` | `#F8E5DD` | 1,10:1 | 14,03:1 | Fundo suave; texto no tema escuro. |
| `--laranja-200` | `#F6D1C1` | 1,29:1 | 12,05:1 | Fundo suave; texto no tema escuro. |
| `--laranja-300` | `#F5B89E` | 1,56:1 | 9,96:1 | Acento sobre fundo escuro. |
| `--laranja-400` | `#F49A6E` | 1,96:1 | 7,89:1 | Igual a `--accent` no tema escuro. |
| `--laranja-500` | `#F46A2E` | 2,74:1 | 5,65:1 | Cor de marca. Fundo, nunca texto pequeno. |
| `--laranja-600` | `#E14E0E` | 3,60:1 | 4,31:1 | **Zona morta** — ver nota abaixo. |
| `--laranja-700` | `#A83D0C` | 5,71:1 | 2,72:1 | Igual a `--accent` no tema claro. |
| `--laranja-800` | `#7C2F0E` | 8,39:1 | 1,85:1 | Texto no tema claro; é o `--purple-dark`. |
| `--laranja-900` | `#4E210E` | 12,31:1 | 1,26:1 | Texto no tema claro; ênfase forte. |

**A zona morta do degrau 600.** O `600` das duas escalas não atinge 4,5:1 nem
sobre o creme (3,92:1 no rosa, 3,60:1 no laranja) nem sobre a tinta (3,95:1 e
4,31:1). Não há tema em que ele sirva como cor de texto. Fica na escala porque é
o passo intermediário natural entre o `500` de marca e o `700` de texto, e é
útil como preenchimento, borda ou estado de `hover` — mas nunca como cor de
texto. Um teste garante que ele continua abaixo do mínimo nos dois temas, para
que ninguém o "conserte" pensando que é um bug.

**Como escolher o degrau.** A regra é uma só: texto sobre o creme usa do `700`
ao `900`; texto sobre a tinta usa do `50` ao `400`; o `500` é cor de marca e vai
em fundo. Os acentos do site saem da escala do laranja: `laranja-700`
(`#A83D0C`) é o `--accent` no tema claro, `laranja-400` (`#F49A6E`) no escuro e
`laranja-800` (`#7C2F0E`) é o `--purple-dark`. A escala do rosa fica registrada
como cor secundária da paleta, disponível para quem precisar, mas não pinta
mais o tema.

**Qual cor é a principal.** O board tem rosa e laranja, e o site usa o
**laranja** como cor de destaque: link, ícone, botão, faixa e foco. O rosa
continua na paleta (escalas e degradê) como cor secundária, sem uso no tema
hoje. Um teste por matiz garante que nenhum token de acento volte ao rosa por
descuido.

#### O degradê de marca

O board tem uma faixa de degradê logo abaixo das cinco amostras, na seção
Paleta. Ela vai do laranja de marca ao rosa de marca:

```css
--degrade-marca: linear-gradient(90deg, #F46A2E 0%, #F04E98 100%);
```

O Illustrator exportou a faixa como 108 quadrados de 123×123 sobrepostos, com
deslocamento de 1,31 px entre um e outro. Não é imagem nem textura: conferi as
cores uma a uma e o resultado é interpolação linear em RGB entre as duas pontas,
com desvio zero. Por isso o token é um `linear-gradient` comum, sem paradas
intermediárias — qualquer navegador reproduz o mesmo resultado.

**Contraste sobre o degradê.** Como a faixa muda de cor ao longo da largura, o
texto precisa passar no pior ponto, não no centro. Medi a faixa inteira em
passos de 5%:

| Cor de texto | Pior contraste | Veredito |
|---|---|---|
| `--tinta` (`#1E1B1C`) | 5,08:1 | Passa em toda a faixa. |
| `--grafite` (`#352F31`) | 3,90:1 | Falha no trecho rosa. |
| Branco (`#FFFFFF`) | 3,02:1 | Falha em toda a faixa. |
| `--creme` (`#F8F3EE`) | 2,74:1 | Falha em toda a faixa. |

Só a `--tinta` serve. Ainda assim, prefira usar o degradê como fundo de área e
manter o texto fora dele ou sobre uma tarja sólida: texto por cima de uma faixa
que muda de cor é frágil mesmo quando o número passa.

O degradê não está aplicado em nenhuma tela hoje. O token existe para que, se
alguém for usá-lo, parta do valor do board em vez de recriar a mistura à mão.

### 3.3 Tipografia

O que está **aplicado hoje**:

- Interface: Geist Sans, carregada via `next/font/google`.
- Números e textos técnicos: Geist Mono, quando necessário.
- PDF: Geist regular/bold e Geist Mono regular/bold, embutidas a partir de
  `public/fonts/`. A licença é SIL Open Font License 1.1, conforme
  [`public/fonts/README.md`](./public/fonts/README.md).
- O letreiramento do logotipo não é uma fonte instalável.

O board de marca (`gsdfgdf.pdf`) declara outra dupla tipográfica:

| Papel no board | Fonte declarada | Uso |
|---|---|---|
| Display | BLASTIMOSANS | Palavra “BLASTIMOSANS” e títulos. |
| Serifa itálica | Bodoni Bk BT (`BodoniBT-BookItalic`) | Slogan e sinais de mais e igual. |
| Rótulos | Bahnschrift | “Logotipo”, “Elementos Gráficos”, “Paleta”, “Fontes”. |

**Essas fontes não foram aplicadas, por licença.** O PDF traz apenas
subconjuntos incorporados (181, 261 e 896 glifos: só os caracteres usados no
board), que não servem como arquivo instalável. E os termos de uso impedem
redistribuição:

- Blastimo Sans (Ari Fadli / Debut Studio) é *free for personal use*; uso
  comercial exige licença paga.
- Bodoni BT é da Bitstream, fonte comercial.
- Bahnschrift é distribuída pela Microsoft, com uso limitado aos produtos
  Microsoft.

Embutir qualquer uma delas em `public/fonts/` de um repositório público
redistribuiria o arquivo sem licença. Para aplicar a tipografia do board é
preciso uma destas saídas: comprar a licença das três, ou escolher substitutas
livres com o mesmo caráter — por exemplo, uma display condensada e pesada no
lugar da Blastimo Sans, e uma Didone itálica de peso *book* no lugar da Bodoni
(como a Playfair Display Italic, sob SIL OFL).

Enquanto isso, a interface continua em Geist, e o slogan usa a mesma fonte do
resto da página, só com caixa alta e letras espaçadas.

### 3.4 Interface e iconografia

- Fundo claro com aparência de papel, cartões brancos, bordas discretas e cantos
  arredondados.
- Botão primário em laranja escuro (`--purple`, `#A83D0C`) com texto branco. O
  laranja é a cor de destaque do site; o rosa fica como cor secundária. Nenhum
  dos dois serve como cor de texto pequeno no tom puro de marca.
- Ícones vêm de `react-icons` (por exemplo, `HiOutlineHome` e `GrMenu`). Não há
  conjunto proprietário de ícones.
- A home usa a versão completa em SVG transparente com 170 px de largura; a
  navbar desktop usa a marca reduzida com 44 px de altura; o menu mobile usa a
  marca reduzida com 72 px de largura.
- A navbar e o menu mobile usam `logo_transparente.png`, então a marca funciona
  nos temas claro e escuro.

## 4. Inventário de ativos

| Ativo | Caminho | Estado | Lacuna |
|---|---|---|---|
| Logotipo reduzido | `src/assets/logo-gz.png` e `logo_transparente.png` | 1160 × 864, PNG opaco e com alfa | Sem versão monocromática e sem SVG da marca reduzida. |
| Logotipo completo | `src/assets/logo-geracao-zine.png`, `.svg` e `-laranja.svg` | 678 × 876, PNG opaco, SVG preto e SVG laranja transparente | PNG sem alfa; o SVG preto serve de base monocromática. |
| Favicon | `src/app/favicon.ico` | 16, 32, 48, 64 e 256 px derivados da marca transparente | Sem versão monocromática. |
| Open Graph | — | Inexistente | Sem imagem de compartilhamento. |
| Manifest / PWA | — | Inexistente | Sem ícones 192/512, sem `theme_color`. |
| Apple Touch Icon | — | Inexistente | iOS usa o favicon ou um recorte. |
| Avatar social | — | Inexistente | Sem versão quadrada recortada para redes. |
| Fonte display | — | Inexistente | Letreiramento só existe dentro do PNG. |
| SVGs em `public/` | `file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg` | Padrões de scaffold | Não são ativos de marca; candidatos a limpeza. |

## 5. Presença digital e identificadores

| Item | Valor atual | Observação |
|---|---|---|
| Organização | `Geracao-Zine` no GitHub | Nome técnico sem acento. |
| Repositório | `Geracao-Zine/geracao-zine` | idem. |
| Pacote | `geracao-zine@0.1.0` | idem. |
| Imagem Docker | `ghcr.io/geracao-zine/geracao-zine` | idem. |
| Produção web | `https://geracao-zine.vercel.app` | URL usada pelo projeto; confirmar antes de divulgar como oficial. |
| Domínio próprio | Não declarado no repositório | O README usa apenas `zine.exemplo.com` como exemplo. |
| Chave local | `geracao-zine:draft` | Identificador técnico. |
| Contato | `silvassteves@gmail.com` | Conforme documentos legais. |
| Titular declarado do serviço | Steve Ferreira da Silva, pessoa física, Cotia/SP | Conforme Termos de Uso. |

Não há, no repositório, registro de perfis oficiais em redes sociais, domínio
próprio ou pacote de imprensa. A licença do código também não está declarada em
um arquivo `LICENSE`, apesar de o README chamar o projeto de open-source. Isso é
uma lacuna separada da marca, mas afeta a percepção de titularidade.

## 6. Distintividade e riscos

### 6.1 O que joga contra o nome

- **“Geração” é palavra comum.** Aparece em muitos nomes de empresas, centros
  educacionais, veículos e projetos.
- **“Zine” é nome genérico de um formato editorial.** Não descreve um software
  específico, mas descreve diretamente o universo do produto.
- A combinação “Geração Zine” é sugestiva e fácil de entender, mas não é um
  neologismo arbitrário. Em análise de marca, isso costuma significar proteção
  mais estreita para o signo nominativo isolado.
- O nome pode ser lido como “a geração dos zines” ou “geração + zine”, o que
  reforça o caráter descritivo/evocativo.

### 6.2 O que joga a favor

- O conjunto visual é autoral e não parece genérico: tipografia de pincel,
  splats, estrelas, raio e cores têm reconhecimento imediato.
- O nome completo não apareceu em registro exato no INPI na busca preliminar.
- O produto já tem uso público, documentação e comunidade em torno do
  repositório, o que ajuda a comprovar uso e a construir secondary meaning.
- A marca mista (nome + logotipo) tende a ser mais distintiva do que o nome
  isolado.

### 6.3 Riscos principais

1. **Fraqueza intrínseca:** o INPI pode entender que “GERAÇÃO ZINE” é uma
   expressão de uso comum ou pouco distintiva para o segmento.
2. **Colidência com “ZINE”:** existem marcas ativas com “ZINE” em classes
   próximas, sobretudo 16 e 35, e um pedido em 41.
3. **Escopo estreito:** registrar apenas a mista protege o conjunto visual, não
   impede necessariamente outra pessoa de usar “Geração Zine” em outro desenho.
4. **Titularidade:** registrar em nome da pessoa física, da organização ou de
   uma futura empresa muda a estratégia e a comprovação de uso.
5. **Cadeia de direitos do logotipo:** não há, no repositório, autor declarado,
   arquivo-fonte ou cessão de direitos da arte. Para registrar, isso precisa
   estar documentado.
6. **Ativos incompletos:** já existem vetor, versão transparente e favicon
   simplificado; faltam versão monocromática e imagem de compartilhamento.
7. **Inconsistência de uso:** o nome aparece com hífen em alguns identificadores
   técnicos e sem hífen na comunicação. Isso é normal em código, mas a regra
   precisa ser explícita para não virar “Geracao Zine” em material público.

## 7. Busca de anterioridade preliminar

Consulta feita em **01/12/2026** na base pública de marcas do INPI
(`servicos.busca.inpi.gov.br`), por consulta automatizada à API pública usada
pelo próprio portal, sem login. Foram pesquisadas formas exatas e radicais, com e
sem acento, e filtros por classe de Nice.

### 7.1 Resultados por nome

| Consulta | Resultado |
|---|---|
| `GERAÇÃO ZINE` exato | 0 registros |
| `GERACAO ZINE` exato | 0 registros |
| `GERAÇÃO-ZINE` / `GERACAO-ZINE` | 0 registros |
| `GERAÇÃOZINE` / `GERACAOZINE` | 0 registros |
| `GERAÇÃO` exato | 20 registros, vários em vigor em segmentos diversos (educação, veículos, comércio) |
| `ZINE` exato | 11 registros, 5 em vigor; o registro da classe 09 (Motorola) está extinto |

### 7.2 Marcas ativas com “ZINE” em classes relevantes

| Processo | Marca | Classe | Status | Titular |
|---|---|---|---|---|
| 907654363 | ESPAÇO ZINE | 16 | Registro em vigor | Editora WMF Martins Fontes Ltda. |
| 912138360 | AMERICA - ZINE | 16 | Registro em vigor | PITTOM & PITTOM Ltda. |
| 909701300 | e-Zine VendaMais | 16 | Registro em vigor | Editora Quantum Ltda. - EPP |
| 827375204 | ZINE | 35 | Registro em vigor | Zine Cultural Comunicação e Entretenimento Ltda. |
| 916008894 | ZINE | 35 | Registro em vigor | André de Antoni Ryszewski |
| 916008827 | ZINE | 24 | Registro em vigor | André de Antoni Ryszewski |
| 916008851 | ZINE | 25 | Registro em vigor | André de Antoni Ryszewski |
| 923472096 | Zine Negócios | 41 | Aguardando recurso contra indeferimento | Romper Administradora de Marcas Eireli |

Resumo por classe, considerando termos que contêm “zine”:

| Classe | Ocorrências | Leitura rápida |
|---|---|---|
| 09 (software e eletrônicos) | 1 | Apenas o registro extinto da Motorola. |
| 16 (impressos) | 5 | Há marcas ativas, o que exige cuidado se o registro incluir papelaria/impressos. |
| 41 (educação, cultura e publicação) | 3 | Há um pedido pendente e um registro extinto; não há registro ativo exato com “zine”. |
| 42 (software e SaaS) | 0 | Nenhuma ocorrência exata na consulta por “zine”. |

### 7.3 Busca web

Uma busca pública na web não encontrou um produto brasileiro de software
chamado “Geração Zine”. Encontrou, em inglês, usos editoriais e expositivos de
“Generation Zine” e “Gen Zine”, além do uso comum da expressão para falar da
relação entre a geração Z e os zines. Isso não é impedimento por si só, mas
mostra que o campo semântico é disputado e que o nome, sozinho, não é muito
distintivo.

### 7.4 Limites da busca

- Consulta automatizada não substitui busca oficial com análise de colidência.
- O sistema do INPI não encontra tudo: variações fonéticas, traduções, grafias
  alternativas, marcas figurativas e pedidos recentes podem não aparecer.
- A busca por classe depende da classificação correta do serviço. A definição
  final deve ser feita por profissional de propriedade industrial.
- Resultados mudam com o tempo. Refaça a busca imediatamente antes de protocolar.

## 8. Estratégia de registro (a decidir)

### 8.1 Tipos de marca

| Tipo | O que protege | Prós | Contras |
|---|---|---|---|
| Nominativa | A palavra “GERAÇÃO ZINE” | Alcance amplo sobre o nome, independente do desenho | Maior risco de objeção por fraqueza/distintividade. |
| Figurativa | Apenas o símbolo/arte | Protege o desenho | Não protege o nome. |
| Mista | Nome + conjunto visual | Mais distintiva; protege a identidade como o público a reconhece | Escopo limitado ao conjunto; não impede outro nome parecido com outra arte. |
| Nominativa + mista | Nome e conjunto | Cobertura mais completa | Custo e gestão maiores. |

Para este projeto, a recomendação preliminar é **nominativa + mista**, se o
orçamento permitir. Se for possível apenas uma, a **mista** é a mais coerente com
o ativo visual atual; a nominativa isolada é a mais exposta à objeção de
fraqueza.

### 8.2 Classes de Nice a considerar

| Classe | Cobre | Prioridade sugerida |
|---|---|---|
| 09 | Software baixável, publicações eletrônicas, aplicativos | Alta, se houver app ou software distribuído. |
| 16 | Impressos, livros, periódicos, material gráfico | Média, se o projeto vender ou distribuir impressos. |
| 41 | Publicação de livros/periódicos, publicação eletrônica, cultura e entretenimento | Alta, pelo serviço de publicação. |
| 42 | SaaS, PaaS, desenvolvimento e hospedagem de software | Alta, pelo serviço web. |
| 35 | Publicidade, gestão de negócios, marketplace | Baixa, salvo se houver plano de loja/comunidade paga. |

A combinação mínima para o produto atual costuma ser **09, 41 e 42**. A 16 entra
se a operação incluir impressos ou licenciamento editorial. Confirmar com
profissional antes de protocolar.

### 8.3 Cor versus preto e branco

Registrar o logotipo em cores pode limitar a proteção àquela combinação. Uma
versão em preto e branco tende a dar mais liberdade de uso, mas precisa existir
e ser fiel ao conjunto. Hoje o repositório só tem o PNG colorido; a versão
monocromática é uma pendência de produção.

### 8.4 Titularidade

O serviço é declarado nos Termos como mantido por **Steve Ferreira da Silva**,
pessoa física, em Cotia/SP. O código e a organização usam o nome
**Geracao-Zine**. Antes de protocolar, decidir se o titular será:

- a pessoa física;
- uma empresa ou associação a ser aberta;
- a organização, se ela tiver personalidade jurídica própria.

A escolha afeta a comprovação de uso, a defesa da marca e a sucessão do projeto.

## 9. Lacunas a resolver

- [ ] Fazer busca oficial no INPI, com análise profissional, para nominativa e
      mista, incluindo variantes fonéticas e as classes 09, 16, 41 e 42.
- [ ] Decidir se o nome “Geração Zine” continua sendo o nome definitivo.
- [ ] Definir titularidade (pessoa física, empresa ou organização).
- [ ] Definir se o registro será nominativo, misto ou ambos.
- [ ] Definir se o logotipo será registrado em cores ou em preto e branco.
- [x] Produzir o arquivo-fonte vetorial do logotipo.
- [ ] Documentar autor, data e cessão de direitos da arte.
- [x] Criar versão transparente oficial e favicon simplificado.
- [ ] Criar versão monocromática, avatar social e imagem Open Graph.
- [x] Consolidar a paleta entre logotipo e tokens do produto — feita a partir do
      board de marca; ver seção 3.2.
- [ ] Licenciar ou substituir as fontes do board (Blastimo Sans, Bodoni BT e
      Bahnschrift); nenhuma pode ser redistribuída no repositório como está.
- [ ] Aplicar a tipografia display do board depois da decisão de licença.
- [ ] Definir domínio próprio e perfis oficiais; verificar disponibilidade.
- [ ] Resolver a licença do código (arquivo `LICENSE`), hoje ausente.
- [ ] Atualizar este documento depois do brainstorm de marca.

## 10. Próximos passos sugeridos

1. **Não protocolar ainda.** Primeiro decidir nome, titularidade e escopo.
2. **Contratar ou consultar profissional de propriedade industrial** para a busca
   oficial e a leitura de colidência.
3. **Reunir a cadeia de direitos do logotipo.** Sem isso, o registro pode ficar
   frágil mesmo que o INPI aceite o pedido.
4. **Produzir o kit mínimo de marca:** vetor, monocromático, transparente,
   favicon simplificado, avatar e Open Graph.
5. **Definir a estratégia de classes** com base no serviço que será efetivamente
   oferecido, não apenas no que existe hoje.
6. **Só então** protocolar, e atualizar o roadmap e este documento com o número
   do processo e a decisão tomada.

## 11. Histórico

| Data | Mudança |
|---|---|
| 10/12/2026 | Logotipos corretos substituem a recriação vetorial: marca GZ transparente na navegação, versão completa em SVG laranja na home e favicon regerado. O teste valida orientação e alfa, sem fixar pixels. |
| 09/12/2026 | Nova marca GZ: monograma reduzido na navbar, no menu mobile e no favicon; versão completa na home. Adicionados SVGs e PNGs transparentes. |
| 01/12/2026 | Engenharia reversa inicial da marca, inventário de ativos, busca preliminar no INPI e registro das decisões pendentes. |
| 08/12/2026 | **Cor principal passa de rosa para laranja.** `--accent`, `--accent-warm`, `--accent-solid`, `--purple` e `--purple-dark` agora valem laranja (`#A83D0C`, `#F49A6E` no escuro, `#7C2F0E`). O rosa fica como cor secundária. Contrastes reverificados: 5,71:1 no claro, 7,89:1 no escuro, botão primário 6,29:1 com branco. |
| 08/12/2026 | Corrigida a descrição do logotipo: o bloco e o “ZINE” são **rosa** (`#F04E98`), não roxo nem laranja. A varredura da página inteira do PDF não encontrou nenhum pixel roxo. |
| 08/12/2026 | Degradê de marca (`#F46A2E` → `#F04E98`) registrado como token `--degrade-marca`. Conferido que é interpolação linear em RGB; só a `--tinta` serve como texto sobre ele. |
| 08/12/2026 | Escalas de variação do rosa e do laranja (dez degraus cada, `50`–`900`), mantendo o matiz da cor de marca. Documentada a zona morta do degrau `600`, que não passa em 4,5:1 em tema nenhum. Testes travam monotonicidade, matiz e contraste por degrau. |
| 07/12/2026 | Board de marca (`gsdfgdf.pdf`) incorporado: paleta de cinco cores aplicada aos tokens (com variantes acessíveis), slogan “publique antes que passe” na home, e registro do bloqueio de licença das fontes Blastimo Sans, Bodoni BT e Bahnschrift. Logotipo segue fora de escopo. |

## 12. Fontes consultadas

- Repositório: `Geracao-Zine/geracao-zine`.
- `README.md`, `ROADMAP.md`, `TERMOS_DE_USO.md`, `POLITICA_DE_PRIVACIDADE.md`.
- `src/app/globals.css`, `src/app/layout.tsx`, `src/app/page.tsx`,
  `src/components/Navbar/index.tsx`, `src/components/BarraInferior/index.tsx`.
- `src/assets/logo-gz.png`, `src/assets/logo_transparente.png`,
  `src/assets/logo-geracao-zine.svg`, `src/assets/logo-geracao-zine-laranja.svg`,
  `src/assets/logo-geracao-zine.png`, `src/app/favicon.ico`.
- Base pública de marcas do INPI: <https://servicos.busca.inpi.gov.br/marcas>.
- Guia de registro de marcas do INPI:
  <https://www.gov.br/inpi/pt-br/servicos/marcas/guia-basico>.
