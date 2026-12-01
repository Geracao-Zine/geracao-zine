# Geração Zine

Plataforma web para criadores independentes transformarem poesias e textos autorais em zines imprimíveis. O autor cadastra o conteúdo aos poucos, escolhe uma dobra de papel e recebe um PDF pronto para impressão.

## Sumário

- [O que é um zine](#o-que-é-um-zine)
- [Estado do projeto](#estado-do-projeto)
- [Stack](#stack)
- [Requisitos](#requisitos)
- [Como rodar](#como-rodar)
- [Scripts](#scripts)
- [Estrutura](#estrutura)
- [Fluxo do produto](#fluxo-do-produto)
- [Convenções de código](#convenções-de-código)
- [Deploy em VPS com Nginx e TLS](#deploy-em-vps-com-nginx-e-tls)
- [Deploy automático](#deploy-automático)
- [Roadmap](#roadmap)
- [Contribuindo](#contribuindo)
- [Licença](#licença)

## O que é um zine

Zines são publicações independentes, feitas fora dos meios tradicionais: espaços de expressão livre onde ideias, arte, cultura e opinião ganham forma sem filtros ou intermediários.

O Geração Zine digitaliza esse processo. Em vez de recortar e colar no papel, o autor monta a publicação na tela e o sistema cuida da diagramação e da imposição das páginas para a dobra escolhida.

## Estado do projeto

O projeto está em desenvolvimento ativo. O roadmap completo, com fases, tarefas e critérios de conclusão, está em [ROADMAP.md](./ROADMAP.md).

**Funcionando hoje**

- Site institucional (`/`), cadastro em quatro etapas (`/Create`) e editor (`/Editor`) com pré-visualização fiel ao PDF.
- Geração de PDF com imposição para as 12 dobras do catálogo, com a capa como página 1, título, autor e data.
- Frente única ou frente e verso, com o verso espelhado na borda da dobra.
- Marcas de corte e dobra opcionais e margem de segurança configurável, com o texto sempre fora da faixa de corte.
- Ajuste automático de fonte por área limitada, com página de continuação identificada.
- Login com Google, sessão em cookie e tabela de usuários no Postgres.
- 340 testes automatizados; build, tipagem e lint verdes.
- Empacotamento em Docker para hospedagem em VPS, com deploy, TLS e rollback documentados.

**Em desenvolvimento**

- Imagem na página, com escala uniforme e enquadramento.
- Salvar zines na conta, com biblioteca pública e reaproveitamento entre autores.
- Editor de layout livre por componentes, no estilo Canva.

Telas de Biblioteca (`/Library`) e Apoio (`/Support`) são placeholders.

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

## Como rodar

```bash
git clone https://github.com/Geracao-Zine/geracao-zine.git
cd geracao-zine
nvm use   # opcional: seleciona a versão do .nvmrc
npm install
npm run dev
```

A aplicação sobe em [http://localhost:3000](http://localhost:3000).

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

## Estrutura

```
src/
├── app/                  # Rotas do App Router
│   ├── page.tsx          # Landing page
│   ├── Create/           # Cadastro do zine (capa e autoria)
│   ├── Editor/           # Editor de páginas e geração do PDF
│   ├── Library/          # Biblioteca de zines (placeholder)
│   ├── Support/          # Página de apoio (placeholder)
│   ├── layout.tsx        # Layout raiz e metadados
│   └── globals.css       # Tokens de cor e fontes
├── components/           # Componentes reutilizáveis
│   ├── Navbar/
│   ├── FontSelector/
│   └── FormatSelector/
└── assets/               # Imagens e logotipos
```

## Fluxo do produto

O objetivo do fluxo é pedir pouca informação por vez, permitindo que o autor adapte o conteúdo durante o processo.

1. **Capa e autoria** — título do zine, nome do autor e escolha de fontes.
2. **Poesias** — cadastro gradual: cada poesia tem título, subtítulo, data e texto, todos opcionais exceto o texto. O autor adiciona, edita, reordena e remove quando quiser.
3. **Revisão** — conferência do conteúdo e das pendências antes de diagramar.
4. **Dobra e impressão** — escolha do modelo de dobra, opção de apenas frente ou frente e verso, marcas de corte e dobra, margem de segurança e download do PDF. Nas dobras que exigem um modo fixo, o seletor mostra o modo efetivo e fica travado: o minizine sai só frente; cadernos e dobras de leitura saem frente e verso.

O rascunho é salvo no navegador (`localStorage`, chave `geracao-zine:draft`) a cada alteração, junto com a etapa atual. Recarregar a página, trocar de etapa ou abrir o link antigo `/Editor?coverTitle=...` não perde o que já foi escrito: um rascunho salvo sempre tem prioridade sobre os parâmetros da URL.

As pendências aparecem já na etapa de poesias e se repetem na revisão, sempre em linguagem direta: "2 poesias sem título", "1 página vazia". A etapa de dobra só é liberada quando existe capa completa e ao menos uma poesia com texto; até lá o botão de avançar fica desabilitado.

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

## Deploy em VPS com Nginx e TLS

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
| HTTPS funciona, HTTP não redireciona | O `--redirect` não foi aplicado; rode o certbot de novo. |
| Site abre sem estilo | `/_next/static/` não está sendo servido; confira o `location` do proxy. |

## Deploy automático

Depois que o servidor está configurado como acima, o deploy passa a ser automático: cada push na `master` roda os testes e, se passarem, publica a imagem e atualiza a produção.

O roteiro manual das seções anteriores continua valendo para a primeira instalação. Daí em diante, quem atualiza é o GitHub Actions.

### O que acontece a cada push na `master`

O workflow é `.github/workflows/deploy.yml` e tem três etapas encadeadas:

| Etapa | O que faz | Onde roda |
|---|---|---|
| `testes` | `lint`, `typecheck` e a suíte completa, contra um Postgres real | Runner do GitHub |
| `imagem` | Constrói a imagem Docker e publica no GHCR com duas tags | Runner do GitHub |
| `deploy` | Puxa a imagem no servidor e troca o container | Sua VPS |

Em pull request só a etapa de testes roda. Ela é obrigatória para o merge, mas não publica imagem nem toca na produção — e PR vindo de fork não teria permissão de escrita no registro de qualquer forma.

Se os testes falharem, nada é publicado. A imagem e o deploy nem começam.

### Por que o build não acontece na VPS

O build do Next consome cerca de 1 GB de RAM, e o requisito mínimo da VPS é justamente 1 GB. Compilar no servidor durante a atualização é o caminho mais curto para o container morrer por falta de memória — e o app fica fora do ar no meio do processo.

Por isso o build é feito no runner do GitHub e a VPS só baixa a imagem pronta. O `docker compose up` usa `--no-build`.

### Configuração única

Estes passos são feitos uma vez, no repositório e no servidor.

**1. Permissão de leitura do pacote**

A imagem vai para `ghcr.io/geracao-zine/geracao-zine`. O `GITHUB_TOKEN` do workflow já tem permissão de escrita (`packages: write`), mas o pacote nasce privado. Para a VPS poder puxá-lo, faça login uma vez com um token com escopo `read:packages`:

```bash
echo "$TOKEN" | docker login ghcr.io -u SEU_USUARIO --password-stdin
```

Alternativa: torne o pacote público em *Packages → geracao-zine → Package settings → Change visibility*. O repositório já é público, e a imagem não guarda segredo nenhum — os valores vêm por variável de ambiente no compose, não da imagem.

**2. Chave SSH de deploy**

Crie um par de chaves dedicado a isso, sem senha:

```bash
ssh-keygen -t ed25519 -C "deploy geracao-zine" -f ~/.ssh/deploy_zine -N ""
```

No servidor, autorize a chave pública:

```bash
mkdir -p ~/.ssh && chmod 700 ~/.ssh
cat >> ~/.ssh/authorized_keys <<'FIM'
cole aqui o conteúdo de ~/.ssh/deploy_zine.pub
FIM
chmod 600 ~/.ssh/authorized_keys
```

**3. Segredos e variáveis no GitHub**

Em *Settings → Environments*, crie o environment `production`. É nele que ficam os segredos do servidor, e não no escopo do repositório: assim só o job de deploy os enxerga. Se quiser uma trava extra, adicione *Required reviewers* — o deploy passa a esperar uma aprovação manual.

Segredos do environment:

| Nome | Valor |
|---|---|
| `DEPLOY_HOST` | IP ou domínio da VPS |
| `DEPLOY_USER` | usuário do SSH (não use `root` se puder) |
| `DEPLOY_SSH_KEY` | conteúdo **completo** de `~/.ssh/deploy_zine`, incluindo as linhas `BEGIN` e `END` |
| `DEPLOY_KNOWN_HOSTS` | saída de `ssh-keyscan -H seu.servidor` |
| `DEPLOY_PORT` | opcional, padrão `22` |

Variável do repositório (*Settings → Secrets and variables → Actions → Variables*):

| Nome | Valor |
|---|---|
| `DEPLOY_PATH` | caminho do clone na VPS, padrão `/opt/geracao-zine` |

`DEPLOY_KNOWN_HOSTS` é opcional, mas preencha. Sem ele o workflow roda `ssh-keyscan` e confia no que a rede entregar no primeiro contato — funciona, mas abre espaço para interceptação.

**4. Usuário no grupo `docker`**

O usuário do SSH precisa rodar `docker` sem `sudo`:

```bash
usermod -aG docker USUARIO
```

Saia e entre de novo na sessão para o grupo valer.

### O que o servidor faz

O workflow chama `scripts/deploy.sh` dentro do clone, passando a tag exata da imagem:

```bash
cd /opt/geracao-zine && git pull --ff-only origin master && ./scripts/deploy.sh ghcr.io/geracao-zine/geracao-zine:sha-1a2b3c4
```

O script:

1. Guarda a imagem em uso como `geracao-zine:anterior`.
2. Puxa a tag nova e a marca como `geracao-zine:latest`.
3. Sobe o container com `--no-build --force-recreate`.
4. Espera o healthcheck ficar `healthy`, por até 45 tentativas de 5 segundos. A folga cobre o `start_period` de 60s mais as 3 tentativas de 30s do healthcheck do compose — o entrypoint aplica as migrations antes de abrir a porta, e um banco lento não pode ser confundido com deploy quebrado.
5. Se não ficar saudável, mostra as últimas 50 linhas do log, volta para `geracao-zine:anterior` e sai com código 1 — o job fica vermelho e o app não fica servindo a versão quebrada.

O rollback é automático e não depende de o registro ainda ter a versão antiga, porque a imagem foi marcada localmente antes do pull.

### Deploy manual

Para publicar sem passar pelo GitHub, ou para testar o script:

```bash
cd /opt/geracao-zine
git pull
./scripts/deploy.sh ghcr.io/geracao-zine/geracao-zine:latest
```

Para reverter a um commit específico sem depender da tag `anterior`, use o roteiro da seção [Rollback](#9-rollback) — ele reconstrói a partir do código, que continua sendo o caminho quando a imagem antiga já saiu do registro.

### Acompanhar e diagnosticar

- *Actions → Testes e deploy* mostra cada etapa e o tempo de cada uma.
- A etapa de deploy escreve um resumo com a imagem, o servidor e o commit aplicados.
- Deploy que falhou no healthcheck: o log do container já sai no próprio job. Para olhar depois, `docker compose logs -f app` no servidor.

| Sintoma | Causa provável |
|---|---|
| `denied: permission_denied` no `docker pull` | A VPS não está autenticada no GHCR, ou o pacote é privado e falta login. |
| `Permission denied (publickey)` | `DEPLOY_SSH_KEY` sem as linhas `BEGIN`/`END`, ou a pública não está no `authorized_keys`. |
| `Host key verification failed` | `DEPLOY_KNOWN_HOSTS` desatualizado depois de recriar a VPS. |
| `permission denied while trying to connect to the Docker daemon` | O usuário do SSH não está no grupo `docker`. |
| Deploy passa, mas o site não muda | O container não foi recriado: confira se o compose usa `image: geracao-zine:latest` e não `build: .`. |
| `git pull` recusa por alteração local | Alguém editou o clone direto na VPS. Use `git status` e `git checkout -- .` antes. |

## Roadmap

O planejamento completo está em [ROADMAP.md](./ROADMAP.md), organizado em seis fases:

1. Node e dependências
2. Docker e hospedagem em VPS
3. Caça e correção de bugs
4. Otimização
5. Padronização de código
6. Fluxo de criação e diagramação

## Contribuindo

1. Abra uma issue descrevendo o problema ou a proposta.
2. Crie uma branch a partir de `master` com nome descritivo (`fix/...`, `feat/...`, `chore/...`).
3. Garanta `npm run lint`, `npm run typecheck` e `npm run build` verdes antes de abrir o PR.
4. Descreva no PR o que mudou e como foi verificado.

## Licença

Projeto open-source mantido pela organização [Geracao-Zine](https://github.com/Geracao-Zine).
