# Geração Zine

Plataforma web para criadores independentes transformarem poesias e textos autorais em zines imprimíveis. O autor cadastra o conteúdo aos poucos, escolhe uma dobra de papel e recebe um PDF pronto para impressão.

## Sumário

- [O que é um zine](#o-que-é-um-zine)
- [Documentos legais](#documentos-legais)
- [Estado do projeto](#estado-do-projeto)
- [Stack](#stack)
- [Requisitos](#requisitos)
- [Como rodar](#como-rodar)
- [Scripts](#scripts)
- [Estrutura](#estrutura)
- [Fluxo do produto](#fluxo-do-produto)
- [Convenções de código](#convenções-de-código)
- [Deploy manual em VPS com Nginx e TLS](#deploy-manual-em-vps-com-nginx-e-tls)
- [Deploy com Coolify](#deploy-com-coolify)
- [Roadmap](#roadmap)
- [Contribuindo](#contribuindo)
- [Licença](#licença)

## O que é um zine

Zines são publicações independentes, feitas fora dos meios tradicionais: espaços de expressão livre onde ideias, arte, cultura e opinião ganham forma sem filtros ou intermediários.

O Geração Zine digitaliza esse processo. Em vez de recortar e colar no papel, o autor monta a publicação na tela e o sistema cuida da diagramação e da imposição das páginas para a dobra escolhida.

## Estado do projeto

O projeto está em desenvolvimento ativo. O roadmap completo, com fases, tarefas e critérios de conclusão, está em [ROADMAP.md](./ROADMAP.md).

**Funcionando hoje**

- Site institucional (`/`), tela de entrada da criação (`/Create`) e editor em quatro etapas (`/Editor`) com pré-visualização fiel ao PDF.
- Geração de PDF com imposição para as 12 dobras do catálogo, com a capa como página 1, título, autor e data.
- Frente única ou frente e verso, com o verso espelhado na borda da dobra.
- Marcas de corte e dobra opcionais, margem de segurança configurável, numeração de páginas e página final de instruções.
- Ajuste automático de fonte por área limitada, com página de continuação identificada.
- Imagem no PDF, como capa e nas poesias, com upload persistente no storage S3/R2 (fallback local em desenvolvimento).
- Ajuste de imagem com alças, proporção travada por padrão, modo livre avisado e recorte por arraste dentro da moldura.
- Limites de imagem: até 16 por zine e 4 MB por arquivo depois da recomposição para 300 dpi, feita antes de gravar.
- Aviso de resolução efetiva: imagem pequena ampliada mostra o dpi calculado e avisa abaixo de 300 dpi.
- Login com Google, sessão em cookie e tabela de usuários no Postgres.
- Rascunho local com debounce e espelhamento automático na conta para quem está logado.
- Salvar zines na conta, lista "Meus zines", visibilidade privada/pública, biblioteca pública em `/Library` (e na home, na âncora `#biblioteca`) com busca e filtro por dobra, favoritos e leitura de zine público.
- Perfil público do autor com `@handle`, bio, edição pelo dono, perfil desligável, seguir/deixar de seguir e lista de conexões.
- Configurações da conta com inativação reversível (o próximo login reativa) e exclusão lógica em cascata (conta e zines ficam inativos, sem apagar linhas), ambas com modal de confirmação.
- Editor livre com texto, título, formas, seleção, arraste, redimensionamento, ordem de empilhamento, trava, página em branco e cor de fundo.
- Avisos, confirmações e dicas no lugar dos diálogos nativos do navegador: o aviso não trava a tela, a confirmação nomeia a ação no botão ("Excluir", "Remover") e a dica explica o botão desabilitado.
- Termos de Uso, Política de Privacidade e aceite legal obrigatório.
- Página de Apoio (`/Support`) com Apoia.se e transparência de custos.
- Mais de 1.200 testes automatizados no CI com Postgres, além de testes de navegador com Playwright focados nas dobras.
- Empacotamento em Docker para VPS, com deploy via GitHub Actions + GHCR + Coolify, TLS e rollback documentados.

**Em desenvolvimento**

- Upload e armazenamento persistente de imagens, com limites, recomposição e texto alternativo.
- Redimensionamento com proporção travada e recorte.
- Migração do rascunho local para a conta no primeiro login.
- Reaproveitamento de zine alheio, botão de reaproveitar e metadados da página pública.
- Cota, moderação e remoção de conteúdo público.
- Templates prontos, imagem no canvas, área segura, persistência do layout livre, arquivo e biblioteca de blocos.
- Upload de avatar, links, destaque e moderação do perfil.

## Documentos legais

- [Termos de Uso](./TERMOS_DE_USO.md)
- [Política de Privacidade](./POLITICA_DE_PRIVACIDADE.md)

As versões web ficam em `/termos` e `/privacidade`. O aceite é obrigatório
depois do login: sem ele, as ações da conta ficam bloqueadas e a recusa encerra
a sessão. A data e a versão aceitas ficam registradas na tabela `users`.

## Stack

| Camada | Tecnologia |
|---|---|
| Framework | Next.js 16 (App Router) |
| UI | React 19, Tailwind CSS 4, react-icons |
| Linguagem | TypeScript 5 (modo estrito) |
| PDF | pdf-lib |
| Lint | ESLint 10 + eslint-config-next |

## Requisitos

- Node.js 26 LTS e npm 11 ou superior. A versão está fixada em [`.nvmrc`](./.nvmrc); o `package.json` declara `engines.node` como `26.x`.
- Git
- Docker, para o Postgres local do `docker-compose.yml` (opcional para abrir a landing e o editor; necessário para login, conta e biblioteca).

## Como rodar

```bash
git clone https://github.com/Geracao-Zine/geracao-zine.git
cd geracao-zine
nvm use   # opcional: seleciona a versão do .nvmrc
npm install
npm run dev
```

A aplicação sobe em [http://localhost:3000](http://localhost:3000). A landing e o editor funcionam sem banco; login, salvamento na conta, biblioteca e perfis precisam do Postgres.

No desenvolvimento, sem as variáveis `S3_*`, as imagens são gravadas em `.data/imagens`. Em produção o upload exige um bucket S3/R2 configurado; veja a seção de deploy com Coolify.

Para subir o banco local e aplicar as migrations:

```bash
cp .env.example .env
# Edite o .env e defina JWT_SECRET (mínimo de 32 caracteres).
docker compose up -d db
set -a; . ./.env; set +a
npm run prisma:deploy
npm run dev
```

Para simular produção localmente:

```bash
npm run build
npm start
```

## Scripts

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento com hot reload |
| `npm run build` | Build de produção |
| `npm start` | Executa o build de produção |
| `npm run lint` | Análise estática com ESLint |
| `npm run typecheck` | Verificação de tipos sem emitir arquivos |
| `npm test` | Suíte completa em `node:test`; sem `DATABASE_URL`, os blocos de banco são pulados |
| `npm run test:e2e` | Testes de navegador com Playwright; sobe o build e usa Chromium |
| `npm run test:e2e:headed` | Os mesmos testes com o navegador visível |
| `npm run prisma:deploy` | Aplica as migrations no banco configurado |
| `npm run prisma:migrate` | Cria e aplica uma migration em desenvolvimento |

Na primeira execução dos testes de navegador, instale o Chromium com `npx playwright install chromium`.

## Estrutura

```
src/
├── app/                  # Rotas do App Router
│   ├── page.tsx          # Landing page
│   ├── Create/           # Entrada da criação: novo zine ou rascunho
│   ├── Editor/           # Editor de páginas e geração do PDF
│   ├── Library/          # Redirecionamento da biblioteca antiga e leitura de um zine
│   ├── Perfil/           # Perfil público e edição do próprio perfil
│   ├── Configuracoes/    # Conta, perfil público e documentos legais
│   ├── Support/          # Apoio via Apoia.se
│   ├── api/              # Auth, zines, autores e aceite legal
│   ├── termos/           # Termos de Uso
│   ├── privacidade/      # Política de Privacidade
│   ├── layout.tsx        # Layout raiz e metadados
│   └── globals.css       # Tokens de cor e fontes
├── components/           # Componentes reutilizáveis
├── domain/               # Tipos e regras do zine
├── hooks/                # Sessão, editor e salvamento
├── lib/                  # PDF, preview, zines e perfis
└── assets/               # Imagens e logotipos
```

## Fluxo do produto

O objetivo do fluxo é pedir pouca informação por vez, permitindo que o autor adapte o conteúdo durante o processo.

1. **Capa e autoria** — título do zine, nome do autor e escolha de fontes.
2. **Poesias** — cadastro gradual: cada poesia tem título, subtítulo, data e texto, todos opcionais exceto o texto. O autor adiciona, edita, reordena e remove quando quiser.
3. **Revisão** — conferência do conteúdo e das pendências antes de diagramar.
4. **Dobra e impressão** — escolha do modelo de dobra, opção de apenas frente ou frente e verso, marcas de corte e dobra, margem de segurança e download do PDF. Nas dobras que exigem um modo fixo, o seletor mostra o modo efetivo e fica travado: o minizine sai só frente; cadernos e dobras de leitura saem frente e verso.

Os botões de criar levam para `/Create`, que oferece começar um zine do zero ou continuar o rascunho salvo; o editor só abre depois dessa escolha. O rascunho é salvo no navegador (`localStorage`, chave `geracao-zine:draft`) com debounce de 250 ms, junto com a etapa atual. Quem está logado também tem o rascunho espelhado na conta, com debounce de 800 ms e liberação ao sair ou esconder a aba. Recarregar a página, trocar de etapa ou abrir o link antigo `/Editor?coverTitle=...` não perde o que já foi escrito: um rascunho salvo sempre tem prioridade sobre os parâmetros da URL.

As pendências aparecem já na etapa de poesias e se repetem na revisão, sempre em linguagem direta: "2 poesias sem título", "1 página vazia". A etapa de dobra só é liberada quando existe capa completa e ao menos uma poesia com texto; até lá o botão de avançar fica desabilitado.

### Conta, biblioteca e perfil

Quem entra com Google guarda os zines na conta. "Meus zines" lista o que é seu, permite abrir, excluir e alternar entre privado e público; privado é o padrão. A biblioteca pública tem página própria em `/Library` e aparece também na home (âncora `#biblioteca`), mostrando apenas zines de outros autores, com busca por título/autor e filtro por dobra. Biblioteca é o segundo item do menu, entre Criar e Apoie. A leitura de um zine público mostra o autor e permite favoritar; o botão de reaproveitar ainda está pendente.

Cada autor tem um perfil em `/Perfil/@handle` (ou pelo uuid), com bio e zines públicos. O dono edita nome, handle, bio e visibilidade do perfil; os demais só leem. Também é possível seguir e deixar de seguir autores, ver seguidores e quem o autor segue.

No desktop, o botão Menu mostra a foto de quem entrou e abre, no clique, navegação, perfil, editar perfil, configurações e sair; sem sessão, o mesmo painel oferece o login. No celular, o hambúrguer tem seções separadas por linhas finas, com a foto e o nome na seção de conta e configurações no fim. A tela `/Configuracoes` reúne os dados da conta, o interruptor de perfil público e os links dos documentos legais.

O aceite dos Termos de Uso e da Política de Privacidade é obrigatório depois do login. Sem ele, as ações da conta ficam bloqueadas.

### Anatomia de uma página do zine

Cada página do zine (o painel diagramado, não a folha A4 inteira) é composta por:

| Campo | Obrigatório | Comportamento |
|---|---|---|
| Título | Não | Ausente não reserva espaço |
| Subtítulo | Não | Ausente não reserva espaço |
| Data | Não | Formato pt-BR, editável |
| Texto principal | Sim | Ocupa a caixa de área fixa que sobra do cabeçalho |

A hierarquia tipográfica é fixa: título > subtítulo > data > corpo. Um campo opcional vazio não deixa faixa em branco — a caixa do texto começa mais acima e cresce. O texto nunca transborda a caixa: o ajuste automático busca o maior corpo que cabe e, quando nem o mínimo cabe, o que sobra segue em página de continuação identificada, sem perder linha.

### Modelos de dobra

Todas as dobras do catálogo têm imposição implementada. Nas dobras de leitura simples a ordem é da esquerda para a direita e de cima para baixo; nas demais a tabela descreve a ordem física. O seletor mostra o diagrama de cada dobra com essa numeração.

| ID | Modelo | Folha | Painéis por face | Ordem de leitura |
|---|---|---|---|---|
| T1 | Banner A4 (uma poesia por folha) | A4 retrato | 1 | única |
| T2 | Duas colunas vertical | A4 retrato | 2 | 1 → 2, esquerda para a direita |
| T3 | Duas colunas horizontal | A4 paisagem | 2 | 1 → 2, cima para baixo |
| T4 | Quatro retângulos | A4 retrato | 4 | 1 → 2 → 3 → 4, em Z |
| T5 | Minizine de 8 páginas | A4 paisagem | 8 | 8 → 1 → 2 → 3 → 4 → 5 → 6 → 7, com a fileira de baixo girada 180° |
| T6 | Tríptico (carta) | A4 paisagem | 3 | frente 1, 6, 3; verso 2, 4, 5 |
| T7 | Dobra em Z | A4 paisagem | 3 | frente 1, 3, 5; verso 2, 4, 6 |
| T8 | Acordeão | A4 paisagem | 4 | frente 1, 3, 5, 7; verso 2, 4, 6, 8 |
| T9 | Gatefold (portas) | A4 paisagem | 4 | frente 8, 7, 6, 1; verso 5, 4, 3, 2 |
| T10 | Folha única frente e verso | A4 retrato | 1 | frente 1, verso 2 |
| T11 | Fanzine grampeado | A4 paisagem | 2 | caderno: (última, primeira) na frente, (segunda, penúltima) no verso |
| T12 | Livrinho de 16 páginas | A4 retrato | 16 | dois minizines empilhados: 1–8 em cima, 9–16 embaixo |

A imposição distribui as páginas dos poemas nas faces do template. Um poema curto ocupa um painel e divide a folha com o próximo; um poema que não cabe num painel continua na face seguinte, identificado como continuação. Quando o conteúdo termina no meio de uma face, os painéis restantes ficam vazios — nenhuma página em branco é inventada.

Em todas as dobras a capa é a página 1 do zine: ela entra na imposição como os demais painéis e ocupa o primeiro slot da primeira face, em vez de sair numa folha separada. No minizine e no livrinho de 16 a folha é uma só, sai sempre em frente única e as fileiras de baixo vão giradas 180° para o texto aparecer em pé depois da dobra. O livrinho de 16 é o minizine com uma fileira a mais: o corte horizontal separa dois cadernos de 8 páginas, um sobre o outro. No fanzine grampeado o número de páginas cresce em múltiplos de 4, para a lombada fechar sem sobra.

Nas dobras de frente e verso (T6, T7, T8, T9 e T10) as demais páginas entram em posições fixas. O verso já sai escrito como o leitor o encontra depois de virar a folha — quem inverte o papel é a impressora. Como essas dobras têm número fixo de painéis, a etapa de dobra avisa quando o conteúdo passa da capacidade: 5 poesias no tríptico e na dobra em Z, 7 no acordeão e no gatefold, 1 na folha única e 15 no livrinho de 16.

### Marcas de corte e dobra

A etapa de dobra traz três opções de acabamento:

- **Marcas de corte e dobra** — ligadas por padrão. Cada canto da folha recebe um L discreto, e cada dobra ou corte ganha um risco curto na borda: tracejado para dobrar, contínuo para cortar. As marcas ficam sempre fora dos painéis, inclusive no verso.
- **Margem de segurança** — 0, 3, 5, 8 ou 10 mm. O texto é medido e desenhado dentro de uma caixa reduzida por essa margem, então uma guilhotina ou uma dobra torta não corta letra. O preview da revisão usa a mesma medida do PDF.
- **Instruções de dobra e montagem** — ligadas por padrão. O PDF ganha uma última página A4 retrato, depois de todas as páginas do zine, com o diagrama da folha em escala, o passo a passo da dobra e a nota de impressão. A página é opcional porque quem já domina a dobra não precisa dela, e quem vai mandar imprimir em gráfica costuma preferir o miolo limpo.

Cada template declara onde dobra e onde corta: o gatefold dobra nas portas e o minizine corta no centro. A margem entra na diagramação, não no desenho — o corpo da fonte é escolhido para caber na caixa já reduzida. Assim o texto nunca chega à faixa de corte, mesmo quando o poema ocupa várias páginas.

A folha de instruções sai depois do pareamento do duplex, e não dentro dele: ela é uma página de referência, não faz parte do miolo, e inserida antes desalinharia frente e verso. Ela também é sempre A4 retrato, mesmo nas dobras que impõem paisagem, porque precisa caber na mesma pilha de papel que o resto do PDF. O diagrama vem do mesmo template que gera a imposição, então dobras, cortes e números das páginas nunca divergem do que foi impresso.

## Convenções de código

- TypeScript estrito, sem `any`; tipos de retorno explícitos em funções exportadas.
- Ponto e vírgula ao final de cada linha de comando.
- Uma responsabilidade por arquivo: regra de negócio não mora em componente de tela.
- Constantes de diagramação (medidas A4, margens, corpos de fonte) centralizadas, sem números mágicos.
- Nomes em português para o domínio do produto e em inglês para infraestrutura e APIs.

## Deploy manual em VPS com Nginx e TLS

> Se você usa Coolify, o roteiro manual abaixo não é necessário. Veja [Deploy com Coolify](#deploy-com-coolify).

O roteiro abaixo publica a aplicação em um domínio próprio, com HTTPS. Ele assume Ubuntu 22.04 ou 24.04 e acesso root por SSH.

### Requisitos da VPS

- 1 vCPU e 1 GB de RAM no mínimo. O build do Next consome cerca de 1 GB; em máquinas menores, adicione swap.
- 10 GB de disco.
- Um domínio com registro DNS do tipo `A` apontando para o IP da VPS. O certificado só é emitido depois que o DNS propaga.
- Portas 80 e 443 liberadas no firewall.

### 1. Instalar o Docker

```bash
apt update
apt install -y ca-certificates curl git
install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
chmod a+r /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo $VERSION_CODENAME) stable" \
  > /etc/apt/sources.list.d/docker.list
apt update
apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
```

Confira com `docker compose version`. Os comandos seguintes não usam `sudo`; se o seu usuário não estiver no grupo `docker`, prefixe cada um com `sudo`.

### 2. Clonar o repositório

```bash
git clone https://github.com/Geracao-Zine/geracao-zine.git /opt/geracao-zine
cd /opt/geracao-zine
```

### 3. Configurar a porta

```bash
cp .env.example .env
```

O `.env.example` traz só `APP_PORT`, que é a porta publicada no host. O container sempre escuta na 3000. Para publicar direto na 80 e deixar o Nginx cuidando do TLS, use `APP_PORT=80`:

```bash
sed -i 's/^APP_PORT=.*/APP_PORT=80/' .env
```

O `.env` não vai para o repositório; o `.gitignore` cobre `.env*` e abre exceção apenas para o `.env.example`.

### 4. Subir a aplicação

```bash
docker compose up -d --build
docker compose ps
```

O `docker-compose.yml` já declara `restart: unless-stopped` e um healthcheck em `/`. Acompanhe até o estado virar `healthy`:

```bash
watch -n 2 'docker compose ps'
```

Teste localmente antes de envolver o Nginx:

```bash
curl -I http://127.0.0.1/
```

Um `200` aqui significa que a aplicação está no ar e o problema, se houver, é no proxy.

### 5. Nginx como proxy reverso

```bash
apt install -y nginx
```

Crie `/etc/nginx/sites-available/geracao-zine`:

```nginx
server {
    listen 80;
    listen [::]:80;
    server_name zine.exemplo.com;

    # O Next ja envia Cache-Control imutavel para estes arquivos, que tem hash
    # no nome. Nao repita o add_header aqui: ele duplicaria o cabecalho.
    location /_next/static/ {
        proxy_pass http://127.0.0.1:80;
        proxy_cache_valid 200 365d;
    }

    location / {
        proxy_pass http://127.0.0.1:80;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_read_timeout 60s;
    }
}
```

Troque `zine.exemplo.com` pelo seu domínio. Se você não mudou o `APP_PORT`, use `proxy_pass http://127.0.0.1:3000;` nos dois `location`.

Ative o site e recarregue:

```bash
ln -s /etc/nginx/sites-available/geracao-zine /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default
nginx -t
systemctl reload nginx
```

O `nginx -t` precisa dizer `syntax is ok` e `test is successful` antes do reload.

### 6. Certificado com Let's Encrypt

```bash
apt install -y certbot python3-certbot-nginx
certbot --nginx -d zine.exemplo.com --redirect --agree-tos -m voce@exemplo.com
```

O `--redirect` faz o certbot acrescentar o redirecionamento de 80 para 443. Ele reescreve o arquivo do site, então confira o resultado depois:

```bash
nginx -t && systemctl reload nginx
curl -I https://zine.exemplo.com/
```

A renovação é automática: o pacote instala um timer do systemd. Verifique com:

```bash
systemctl list-timers | grep certbot
certbot renew --dry-run
```

O `--dry-run` testa a renovação sem consumir cota do Let's Encrypt. Rode-o uma vez após a instalação.

### 7. Headers de segurança

Crie `/etc/nginx/snippets/security-headers.conf`:

```nginx
add_header X-Content-Type-Options "nosniff" always;
add_header X-Frame-Options "SAMEORIGIN" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header Permissions-Policy "camera=(), microphone=(), geolocation=()" always;
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
```

Inclua o snippet dentro do bloco `server` que escuta na 443, antes dos `location`:

```nginx
include /etc/nginx/snippets/security-headers.conf;
```

Duas ressalvas que costumam morder:

- `add_header` não é herdado por blocos `location` que declarem `add_header` próprio. Se um dia você adicionar um `add_header` dentro de um `location`, os headers do `server` deixam de valer ali e precisam ser repetidos.
- Só habilite o `Strict-Transport-Security` quando o HTTPS estiver estável. Ele faz o navegador recusar HTTP por um ano.

### 8. Atualizar

```bash
cd /opt/geracao-zine
git pull
docker compose up -d --build
docker compose ps
```

O `up -d --build` reconstrói a imagem e recria o container. Como o healthcheck existe, `docker compose ps` mostra `healthy` quando a nova versão respondeu de fato.

Para conferir que a versão no ar é a esperada:

```bash
git log -1 --format='%h %s'
curl -sI https://zine.exemplo.com/ | head -1
```

### 9. Rollback

O rollback volta o código para o commit anterior e reconstrói:

```bash
cd /opt/geracao-zine
git log --oneline -5          # identifique o commit bom
git checkout <commit>          # ex.: 216c092
docker compose up -d --build
docker compose ps
```

Depois de estabilizar, volte para a linha principal:

```bash
git checkout master
```

Se você preferir não depender do histórico do git, marque a imagem antes de cada atualização e volte para ela:

```bash
# antes de atualizar
docker tag geracao-zine:latest geracao-zine:anterior

# para voltar
docker compose down
docker tag geracao-zine:anterior geracao-zine:latest
docker compose up -d
```

O segundo caminho não recompila nada e volta em segundos; ele depende de a tag ter sido criada antes da atualização.

### Problemas comuns

| Sintoma | Causa provável |
|---|---|
| `curl 127.0.0.1` recusa conexão | Container não subiu: veja `docker compose logs app`. |
| Container reinicia em loop | Build falhou ou falta memória. Confira `docker compose logs` e adicione swap. |
| Nginx devolve 502 | A porta do `proxy_pass` não bate com o `APP_PORT` do `.env`. |
| Certbot falha na validação | O DNS ainda não aponta para a VPS, ou a porta 80 está bloqueada. |
| HTTPS funciona, HTTP não redireciona | O `--redirect` não foi aplicado; rode o certbot novamente. |
| Site abre sem estilo | `/_next/static/` não está sendo servido; confira o `location` do proxy. |

## Deploy com Coolify

Se a VPS é gerenciada pelo Coolify, o Coolify não precisa construir a aplicação. O GitHub Actions continua rodando os testes e publicando a imagem no GHCR; o Coolify só puxa essa imagem e troca o container.

```text
push na master
   ↓
GitHub Actions: testes → build → GHCR (latest + sha-xxxxxxx)
   ↓
webhook do Coolify
   ↓
Coolify puxa a imagem e recria o container
```

### O que acontece a cada push na `master`

O workflow é `.github/workflows/deploy.yml` e tem três etapas encadeadas:

| Etapa | O que faz | Onde roda |
|---|---|---|
| `testes` | `lint`, `typecheck` e a suíte completa, contra um Postgres real | Runner do GitHub |
| `imagem` | Constrói a imagem Docker e publica no GHCR com duas tags | Runner do GitHub |
| `deploy` | Dispara o webhook do Coolify, que puxa a imagem e recria o container | Coolify + VPS |

Em pull request só a etapa de testes roda. Ela é obrigatória para o merge, mas não publica imagem nem toca na produção.

Se os testes falharem, nada é publicado. A imagem e o deploy nem começam.

### Por que o build não acontece na VPS

O build do Next consome cerca de 1 GB de RAM, e o requisito mínimo da VPS é justamente 1 GB. Compilar no servidor durante a atualização é o caminho mais curto para o container morrer por falta de memória.

Por isso o build é feito no runner do GitHub e o Coolify só baixa a imagem pronta. Se você preferir que o Coolify construa direto do Git, configure um **Build Server** separado; não use a própria VPS de produção para isso.

### Configuração única

Estes passos são feitos uma vez, no Coolify e no GitHub.

**1. Permissão de leitura do pacote**

A imagem vai para `ghcr.io/geracao-zine/geracao-zine`. O `GITHUB_TOKEN` do workflow tem permissão de escrita (`packages: write`), mas o pacote nasce privado.

No Coolify, abra **Registries → GHCR** e faça login com um token que tenha `read:packages`. Alternativa: torne o pacote público em *Packages → geracao-zine → Package settings → Change visibility*. A imagem não guarda segredo; os valores entram por variável de ambiente no Coolify.

**2. Criar o recurso no Coolify**

Crie um recurso do tipo **Docker Image**:

| Campo | Valor |
|---|---|
| Image Name | `ghcr.io/geracao-zine/geracao-zine` |
| Tag | `latest`, ou uma tag imutável `sha-xxxxxxx` |
| Porta interna | `3000` |
| Healthcheck | path `/`, porta `3000`, start period `60` |
| Domínio | o domínio público da aplicação |

Não use o `docker-compose.yml` do repositório como recurso do Coolify: ele sobe um Postgres junto e tenta construir a imagem. No Coolify, a aplicação e o banco são recursos separados.

**3. Variáveis de ambiente**

Na aplicação do Coolify:

```env
NODE_ENV=production
PORT=3000
HOSTNAME=0.0.0.0
NEXT_TELEMETRY_DISABLED=1

DATABASE_URL=postgresql://usuario:senha@host-interno:5432/banco?schema=public
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
JWT_SECRET=...

S3_BUCKET=geracao-zine
# Backblaze B2: o endpoint tem a regiao no host e a mesma regiao vai em
# S3_REGION. `S3_REGION=auto` e valor do R2 e falha aqui com
# SignatureDoesNotMatch. O B2 nao atende http://, so https://.
S3_ENDPOINT=https://s3.us-east-005.backblazeb2.com
S3_REGION=us-east-005
S3_ACCESS_KEY_ID=...
S3_SECRET_ACCESS_KEY=...
S3_FORCE_PATH_STYLE=true
```

Crie um recurso **PostgreSQL** no Coolify e use a URL interna dele em `DATABASE_URL`. O `docker-entrypoint.sh` aplica as migrations antes de abrir a porta, com novas tentativas caso o banco ainda não aceite conexões.

As imagens de capa e de poema vão para um bucket S3/B2 privado. Crie o bucket no Backblaze B2 (ou Cloudflare R2), uma Application Key com leitura e escrita, e preencha as variáveis `S3_*`. Sem elas, a produção responde `503` no upload em vez de gravar em disco efêmero.

O endpoint e a região precisam combinar: o B2 assina a região junto com o endpoint, então `https://s3.us-east-005.backblazeb2.com` só funciona com `S3_REGION=us-east-005`. A aplicação valida isso na subida e responde `503` com a mensagem do que está errado, em vez de devolver `500`.

**4. Webhook e token**

No Coolify:

1. **Keys & Tokens → API tokens** → crie um token com permissão de **deploy**.
2. Abra a aplicação → **Webhooks** → copie o **Deploy Webhook (auth required)**.

O webhook atual aceita **POST**; um GET responde `405`.

No GitHub, em *Settings → Environments → production*, crie os segredos:

| Nome | Valor |
|---|---|
| `COOLIFY_WEBHOOK` | URL completa do Deploy Webhook copiada do Coolify |
| `COOLIFY_TOKEN` | token de API com permissão de deploy |

O environment `production` restringe quem lê os segredos. Se quiser uma trava extra, adicione *Required reviewers* — o deploy passa a esperar uma aprovação manual.

### O que o workflow faz

Depois que a imagem é publicada, o job de deploy:

1. Confere se `COOLIFY_WEBHOOK` e `COOLIFY_TOKEN` existem, falhando com uma mensagem clara se faltar algum.
2. Envia um `POST` para o webhook com `Authorization: Bearer $COOLIFY_TOKEN`.
3. Escreve no resumo a imagem, o destino Coolify e o commit.

O webhook apenas **enfileira** o deploy. O status real fica na aba **Deployments** do Coolify; um `200` ou `202` no GitHub Actions significa que o pedido foi aceito.

### Migrations e banco

O `docker-entrypoint.sh` roda `prisma migrate deploy` antes de iniciar o servidor. Como o Postgres do Coolify pode subir alguns segundos depois da aplicação, o entrypoint tenta novamente antes de desistir.

Se as migrations falharem:

- confira se `DATABASE_URL` aponta para o host interno do Postgres do Coolify;
- confira se o banco e o usuário existem;
- veja os logs da aplicação no Coolify. O deploy fica marcado como falho em vez de servir uma versão com o schema errado.

### Rollback

O Coolify mantém o histórico de deployments e permite reimplantar uma versão anterior. Para rollback previsível, use uma tag imutável `sha-xxxxxxx` ou um digest, em vez de `latest`: uma tag mutável pode apontar para outra imagem no próximo deploy.

O workflow já publica `latest` e `sha-<commit>`. Se quiser usar a tag exata no Coolify, troque a tag do recurso **Docker Image** antes de disparar o deploy.

### Acompanhar e diagnosticar

- *Actions → Testes e deploy* mostra cada etapa e o tempo de cada uma.
- *Coolify → aplicação → Deployments* mostra o deploy enfileirado e o log do container.
- Para olhar depois, use os logs da aplicação no Coolify ou `docker logs` no servidor.

| Sintoma | Causa provável |
|---|---|
| `401` ou `403` no webhook | `COOLIFY_TOKEN` ausente, inválido ou sem permissão de deploy. |
| `404` no webhook | URL do `COOLIFY_WEBHOOK` errada ou recurso removido do Coolify. |
| `denied: permission_denied` no pull | O Coolify não está autenticado no GHCR, ou o pacote é privado e falta login. |
| Aplicação unhealthy | Migrations, `DATABASE_URL` ou variáveis de ambiente erradas. Veja os logs no Coolify. |
| Deploy passa, mas o site não muda | O Coolify não recriou o container ou a tag da imagem não foi atualizada. |
| Migration falha por conexão | O `DATABASE_URL` não usa o host interno do Postgres do Coolify. |

### Deploy manual

No Coolify, use **Redeploy** na aplicação. Para o roteiro alternativo com Nginx, sem Coolify, o `scripts/deploy.sh` continua disponível:

```bash
cd /opt/geracao-zine
git pull
./scripts/deploy.sh ghcr.io/geracao-zine/geracao-zine:latest
```

## Roadmap

O planejamento completo está em [ROADMAP.md](./ROADMAP.md), organizado em dez fases:

1. Node e dependências — concluída
2. Docker e hospedagem em VPS — concluída
3. Caça e correção de bugs — concluída, restando validações de estados vazios e telas pequenas
4. Otimização — concluída, restando a medição com Lighthouse
5. Padronização de código — concluída, restando design system e acessibilidade básica
6. Fluxo de criação e diagramação — concluída, restando hifenização, validação física e giro da folha
7. Imagem — em andamento; o aviso de DPI já está entregue e a próxima frente é o armazenamento de imagens
8. Conta e biblioteca — em andamento; restam migração do rascunho, reaproveitamento, página pública e moderação
9. Layout livre por componentes — em andamento; a fundação, o canvas, as formas e a cor de fundo já estão no código
10. Perfil do autor — em andamento; restam avatar, links, destaque e moderação

A fila detalhada, as dependências e o status de cada issue ficam no ROADMAP.

## Contribuindo

1. Abra uma issue descrevendo o problema ou a proposta.
2. Crie uma branch a partir de `master` com nome descritivo (`fix/...`, `feat/...`, `chore/...`).
3. Garanta `npm run lint`, `npm run typecheck` e `npm run build` verdes antes de abrir o PR.
4. Descreva no PR o que mudou e como foi verificado.

## Licença

Projeto open-source mantido pela organização [Geracao-Zine](https://github.com/Geracao-Zine).
