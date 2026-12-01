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
  “ZINE” em laranja, splats pretos, bloco roxo, estrelas e respingos de tinta.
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

> Publique suas ideias. Crie seu próprio Zine.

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

O logotipo é uma marca mista: o nome escrito à mão aparece dentro de uma
composição gráfica. Elementos identificáveis:

- bloco roxo com textura de tinta spray;
- splat preto central, com respingos e escorridos;
- “GERAÇÃO” em branco, com letras de pincel e pequenas falhas de tinta;
- “ZINE” em laranja, também com letras de pincel;
- raio/traço branco sob “ZINE”, funcionando como sublinhado;
- estrelas brancas e laranja;
- fundo off-white na versão principal, simulando papel.

O letreiramento é parte da imagem; não existe uma fonte de marca separada no
repositório. O logotipo também não tem versão vetorial (SVG, AI, EPS ou PDF)
versionada.

Imagens atuais:

- [`src/assets/GeraçãoZine.png`](./src/assets/GeraçãoZine.png): 1024 × 1024,
  fundo off-white opaco. É a versão usada na home, na navbar e no menu mobile.
- [`src/assets/logo_transparente.png`](./src/assets/logo_transparente.png):
  1024 × 1024, fundo transparente. Hoje é usada apenas como fixture no teste de
  imagem de capa, não na interface.
- [`src/app/favicon.ico`](./src/app/favicon.ico): miniaturas de 16, 32 e 48 px
  derivadas do logotipo.

O favicon preserva o desenho completo. Em 16 px, o excesso de detalhe (estrelas,
respingos e letras) tende a virar uma mancha; uma versão simplificada ainda não
existe.

### 3.2 Cores

As cores de marca declaradas no produto estão em
[`src/app/globals.css`](./src/app/globals.css):

| Token | Claro | Escuro | Uso |
|---|---|---|---|
| `--background` | `#F2EDE9` | `#0D0D0D` | Fundo tipo papel; fundo escuro no tema noturno. |
| `--foreground` | `#0D0D0D` | `#F2EDE9` | Texto principal. |
| `--orange` | `#F2811D` | `#F2811D` | Cor de marca e acento quente. Não serve para texto pequeno sobre fundo claro. |
| `--purple` | `#8451A6` | `#8451A6` | Cor de marca. Também não passa contraste para texto pequeno. |
| `--purple-dark` | `#63268C` | `#63268C` | Fundo de botão e acento sólido. Em tema escuro, não serve como texto. |
| `--accent` | `#63268C` | `#C084FC` | Acento textual; muda no tema escuro para manter contraste. |
| `--accent-warm` | `#A34A08` | `#C98A4B` | Acento quente com contraste para texto. |
| `--surface` | `#FFFFFF` | `#18181B` | Cartões e superfícies. |

Cores amostradas no logotipo: roxo profundo próximo de `#632585` e `#7F3084`,
laranja próximo de `#EE9128`, off-white próximo de `#FEF8F3`, além do preto.
Há uma divergência pequena, mas real, entre o roxo do logotipo e o token
`--purple` (`#8451A6`), e entre o off-white do PNG e o `--background`
(`#F2EDE9`). Antes de produzir material oficial, vale consolidar uma paleta única.

### 3.3 Tipografia

- Interface: Geist Sans, carregada via `next/font/google`.
- Números e textos técnicos: Geist Mono, quando necessário.
- PDF: Geist regular/bold e Geist Mono regular/bold, embutidas a partir de
  `public/fonts/`. A licença é SIL Open Font License 1.1, conforme
  [`public/fonts/README.md`](./public/fonts/README.md).
- O letreiramento do logotipo não é uma fonte instalável. Não existe uma fonte
  display própria para títulos de campanha.

### 3.4 Interface e iconografia

- Fundo claro com aparência de papel, cartões brancos, bordas discretas e cantos
  arredondados.
- Botão primário em roxo escuro com texto branco; laranja aparece como acento,
  não como cor de texto pequeno.
- Ícones vêm de `react-icons` (por exemplo, `HiOutlineHome` e `GrMenu`). Não há
  conjunto proprietário de ícones.
- A home usa o logotipo em 300 px; a navbar desktop em 44 px; o menu mobile em
  72 px.
- A navbar usa o PNG opaco mesmo no tema escuro. Como o arquivo tem fundo
  off-white, o resultado é um quadrado claro sobre o fundo escuro. A versão
  transparente existe, mas ainda não foi adotada na interface.

## 4. Inventário de ativos

| Ativo | Caminho | Estado | Lacuna |
|---|---|---|---|
| Logotipo principal | `src/assets/GeraçãoZine.png` | 1024 × 1024, PNG opaco | Sem vetor, sem versão monocromática. |
| Logotipo transparente | `src/assets/logo_transparente.png` | 1024 × 1024, PNG com alfa | Não usado na UI; validar contraste nos dois temas. |
| Favicon | `src/app/favicon.ico` | 16, 32 e 48 px | Detalhado demais para 16 px; sem versão simplificada. |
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
6. **Ativos incompletos:** sem vetor, versão monocromática, favicon simplificado
   e imagem de compartilhamento, a marca fica limitada a um PNG.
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
- [ ] Localizar ou produzir o arquivo-fonte vetorial do logotipo.
- [ ] Documentar autor, data e cessão de direitos da arte.
- [ ] Criar versão monocromática, versão transparente oficial, favicon
      simplificado, avatar social e imagem Open Graph.
- [ ] Consolidar a paleta entre logotipo e tokens do produto.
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
| 01/12/2026 | Engenharia reversa inicial da marca, inventário de ativos, busca preliminar no INPI e registro das decisões pendentes. |

## 12. Fontes consultadas

- Repositório: `Geracao-Zine/geracao-zine`.
- `README.md`, `ROADMAP.md`, `TERMOS_DE_USO.md`, `POLITICA_DE_PRIVACIDADE.md`.
- `src/app/globals.css`, `src/app/layout.tsx`, `src/app/page.tsx`,
  `src/components/Navbar/index.tsx`, `src/components/BarraInferior/index.tsx`.
- `src/assets/GeraçãoZine.png`, `src/assets/logo_transparente.png`,
  `src/app/favicon.ico`.
- Base pública de marcas do INPI: <https://servicos.busca.inpi.gov.br/marcas>.
- Guia de registro de marcas do INPI:
  <https://www.gov.br/inpi/pt-br/servicos/marcas/guia-basico>.
