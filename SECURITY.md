# Politica de seguranca

## Versoes suportadas

O projeto esta em desenvolvimento ativo e ainda nao publicou uma versao 1.0. A
correcao de seguranca sai no `master`; nao ha branches de manutencao de versoes
antigas.

| Versao | Suporte |
| ------ | ------- |
| `master` | Sim |
| Qualquer outra branch | Nao |

## Como relatar uma vulnerabilidade

**Nao abra issue publica para uma vulnerabilidade.** Uma issue aberta expoe o
problema antes de existir correcao.

O relato privado do GitHub esta desabilitado neste repositorio. Por isso, use um
destes canais:

1. **Security advisory privado** — abra em
   <https://github.com/Geracao-Zine/geracao-zine/security/advisories/new>. E o
   canal preferido, porque mantem a discussao restrita ao time.
2. **E-mail** — escreva para a organizacao pelo endereco de contato do perfil
   <https://github.com/Geracao-Zine>, com o assunto `[seguranca] geracao-zine`.

Inclua no relato, quando possivel:

- a versao ou o commit afetado;
- o passo a passo para reproduzir;
- o impacto que voce observou;
- uma sugestao de correcao, se tiver.

## O que esperar

- Confirmacao de recebimento em ate 7 dias.
- Uma avaliacao inicial com prazo estimado de correcao.
- Credito no advisory ou no commit, se voce quiser ser citado.

Como o projeto e mantido por voluntarios, nao ha prazo garantido de correcao.
Vulnerabilidades que permitem execucao de codigo, vazamento de dados de outra
pessoa ou tomada de conta tem prioridade.

## Escopo

O que interessa para este projeto, dado o que ele faz hoje:

- **Autenticacao e sessao** — login com Google, cookie de sessao e o JWT
  assinado com `JWT_SECRET`. Interessa: forjar sessao, sequestrar cookie, entrar
  na conta de outra pessoa.
- **Autorizacao entre usuarios** — cada pessoa so edita os proprios zines.
  Interessa: ler ou alterar zine alheio, inclusive os marcados como publicos.
- **Entrada de texto e imagem** — conteudo autoral vira PDF. Interessa:
  injecao de HTML ou script pelo conteudo do zine, consumo de memoria ou CPU
  por entrada malformada.
- **Geracao de PDF** — a imposicao e feita no servidor com `pdf-lib`.
  Interessa: execucao de codigo, leitura de arquivo do servidor, negacao de
  servico por documento gigante.
- **Dependencias** — o `master` roda `npm audit` zerado. Ver a secao
  "Dependencias e vulnerabilidades" do [AGENTS.md](./AGENTS.md) para o metodo.

## Fora de escopo

- Ataques que exigem acesso fisico ao dispositivo da vitima.
- Engenharia social contra a equipe do projeto.
- Relatorios gerados por scanner sem prova de exploracao (por exemplo, um
  aviso de dependencia desatualizada sem caminho de ataque demonstrado).
- O banner de push do Dependabot que conta alertas antigos do historico. Ele
  nao reflete o estado do `master`; o motivo esta documentado no
  [AGENTS.md](./AGENTS.md).

## Praticas do projeto

- Segredos ficam em variavel de ambiente (`DATABASE_URL`, `JWT_SECRET`,
  `GOOGLE_CLIENT_ID`), nunca no repositorio.
- O `package-lock.json` e versionado e o deploy usa `npm ci`.
- As correcoes de dependencia ficam travadas por teste em
  `tests/dependency-overrides.test.mjs`, para nao regredirem em silencio.
