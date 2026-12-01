import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { chmod, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("..", import.meta.url));
const script = join(raiz, "scripts/deploy.sh");
const workflow = join(raiz, ".github/workflows/deploy.yml");

const ler = async (caminho) => readFile(caminho, "utf8");

// --- o script roda de verdade -----------------------------------------------

/**
 * Monta um diretorio com um `docker` falso e um compose falso que registram
 * cada chamada. O script e executado de fato: o que se testa e o comportamento
 * (ordem, codigo de saida, rollback), nao o texto dele.
 */
async function cenario({ saudes = ["healthy"], temAnterior = true, tentativas = 2 } = {}) {
	const dir = await mkdtemp(join(tmpdir(), "deploy-"));
	const bin = join(dir, "bin");
	const registro = join(dir, "chamadas.txt");
	const contador = join(dir, "contador.txt");
	const anterior = join(dir, "tem-anterior");

	await mkdir(bin, { recursive: true });
	await writeFile(registro, "");
	await writeFile(contador, "0");
	if (temAnterior) await writeFile(anterior, "1");

	// `docker inspect` devolve a proxima saude da lista e avanca o contador.
	await writeFile(
		join(bin, "docker"),
		[
			"#!/bin/sh",
			`echo "docker $*" >> "${registro}"`,
			'case "$1" in',
			"  inspect)",
			`    n=$(cat "${contador}")`,
			`    echo $((n + 1)) > "${contador}"`,
			`    i=0`,
			`    for s in ${saudes.join(" ")}; do`,
			`      if [ "$i" = "$n" ]; then echo "$s"; exit 0; fi`,
			"      i=$((i + 1))",
			"    done",
			`    echo "\${ULTIMA:-unhealthy}"`,
			"    ;;",
			"  image)",
			`    [ -f "${anterior}" ] && exit 0 || exit 1`,
			"    ;;",
			"esac",
			"exit 0",
			"",
		].join("\n"),
	);
	await chmod(join(bin, "docker"), 0o755);

	await writeFile(
		join(dir, "compose"),
		[
			"#!/bin/sh",
			`echo "compose $*" >> "${registro}"`,
			'if [ "$1" = "ps" ]; then',
			'  echo "container-1"',
			"fi",
			"exit 0",
			"",
		].join("\n"),
	);
	await chmod(join(dir, "compose"), 0o755);

	return {
		dir,
		chamadas: async () => readFile(registro, "utf8"),
		async rodar(args = ["ghcr.io/geracao-zine/geracao-zine:sha-1a2b3c4"]) {
			return new Promise((resolve) => {
				execFile(
					"sh",
					[script, ...args],
					{
						cwd: dir,
						env: {
							PATH: `${bin}:${process.env.PATH}`,
							COMPOSE: join(dir, "compose"),
							SAUDE_INTERVALO: "0",
							SAUDE_TENTATIVAS: String(tentativas),
						},
					},
					(erro, stdout, stderr) => {
						resolve({ codigo: erro ? erro.code : 0, stdout, stderr });
					},
				);
			});
		},
		async limpar() {
			await rm(dir, { recursive: true, force: true });
		},
	};
}

test("sem argumento o script explica o uso e sai com 2", async () => {
	const c = await cenario();

	try {
		const { codigo, stderr } = await c.rodar([]);

		assert.equal(codigo, 2);
		assert.match(stderr, /uso:/);
	} finally {
		await c.limpar();
	}
});

test("o deploy puxa a imagem, marca e sobe sem reconstruir", async () => {
	const c = await cenario({ saudes: ["starting", "healthy"] });

	try {
		const { codigo, stdout } = await c.rodar();

		assert.equal(codigo, 0, stdout);

		const chamadas = await c.chamadas();

		assert.match(chamadas, /docker pull ghcr\.io\/geracao-zine\/geracao-zine:sha-1a2b3c4/);
		assert.match(chamadas, /docker tag ghcr\.io\/geracao-zine\/geracao-zine:sha-1a2b3c4 geracao-zine:latest/);

		// O build acontece no CI. Compilar no servidor de 1 GB derrubaria o app.
		assert.ok(!chamadas.includes("--build"), "o deploy nao pode reconstruir a imagem no servidor");
		assert.match(chamadas, /compose up -d --no-build --force-recreate app/);

		// Pull e tag precisam vir antes do `up`, senao sobe a imagem velha.
		assert.ok(chamadas.indexOf("docker pull") < chamadas.indexOf("compose up -d"));
	} finally {
		await c.limpar();
	}
});

test("a imagem em uso e guardada antes de ser trocada", async () => {
	const c = await cenario({ saudes: ["healthy"] });

	try {
		await c.rodar();

		const chamadas = await c.chamadas();

		assert.match(chamadas, /docker tag geracao-zine:latest geracao-zine:anterior/);
		assert.ok(
			chamadas.indexOf("geracao-zine:anterior") < chamadas.indexOf("docker pull"),
			"guardar a imagem anterior precisa acontecer antes do pull",
		);
	} finally {
		await c.limpar();
	}
});

test("deploy que nao fica saudavel volta para a imagem anterior e falha", async () => {
	const c = await cenario({ saudes: ["unhealthy"], temAnterior: true });

	try {
		const { codigo, stderr } = await c.rodar();

		assert.equal(codigo, 1, "o job precisa falhar para o GitHub mostrar o deploy quebrado");

		const chamadas = await c.chamadas();

		assert.match(chamadas, /compose logs/, "o log do container precisa sair para o diagnostico");
		assert.match(chamadas, /docker tag geracao-zine:anterior geracao-zine:latest/);
		assert.match(stderr, /voltar|Rollback/i);
	} finally {
		await c.limpar();
	}
});

test("o rollback nao roda quando nao existe imagem anterior", async () => {
	const c = await cenario({ saudes: ["unhealthy"], temAnterior: false });

	try {
		const { codigo, stdout, stderr } = await c.rodar();

		assert.equal(codigo, 1);

		const chamadas = await c.chamadas();

		assert.ok(
			!chamadas.includes("geracao-zine:anterior geracao-zine:latest"),
			"nao ha o que restaurar no primeiro deploy",
		);
		assert.match(`${stdout}${stderr}`, /primeiro deploy/i);
	} finally {
		await c.limpar();
	}
});

test("container que morreu faz o deploy falhar sem esperar o timeout", async () => {
	// `exited` e definitivo: esperar as 30 tentativas so atrasaria o rollback.
	const c = await cenario({ saudes: ["exited"], temAnterior: true });

	try {
		const { codigo, stderr } = await c.rodar();

		assert.equal(codigo, 1);
		assert.match(stderr, /exited/i);
	} finally {
		await c.limpar();
	}
});

test("o script espera a saude em vez de assumir que subiu", async () => {
	// Dois `starting` antes do `healthy`: o script precisa continuar tentando.
	const c = await cenario({ saudes: ["starting", "starting", "healthy"], tentativas: 3 });

	try {
		const { codigo } = await c.rodar();

		assert.equal(codigo, 0);
	} finally {
		await c.limpar();
	}
});

test("o timeout do script cobre o healthcheck do compose", async () => {
	// O compose espera `start_period` + `retries * interval` antes de declarar
	// `unhealthy`. Se o script desistir antes disso, todo deploy lento vira
	// rollback; se esperar demais, o job demora sem motivo.
	const yml = await ler(join(raiz, "docker-compose.yml"));
	const texto = await ler(script);

	// So o bloco do `app` interessa: o `db` tem healthcheck proprio, com
	// outros numeros.
	const app = yml.slice(yml.indexOf("  app:"));
	const campo = (nome) => app.slice(app.indexOf(`${nome}:`)).split("\n")[0];

	const segundos = (valor) => {
		const m = /(\d+)([sm])/.exec(valor);
		assert.ok(m, `duracao inesperada: ${valor}`);
		return Number(m[1]) * (m[2] === "m" ? 60 : 1);
	};

	const piorCaso =
		segundos(campo("start_period")) +
		segundos(campo("interval")) * Number(/(\d+)/.exec(campo("retries"))[1]);

	const tentativas = Number(/SAUDE_TENTATIVAS:-(\d+)/.exec(texto)[1]);
	const intervalo = Number(/SAUDE_INTERVALO:-(\d+)/.exec(texto)[1]);

	assert.ok(
		tentativas * intervalo >= piorCaso,
		`o script espera ${tentativas * intervalo}s, mas o healthcheck pode levar ${piorCaso}s`,
	);
});

test("o script nao depende de bash", async () => {
	// A VPS do README e Ubuntu, mas o shebang `sh` promete POSIX; um `[[ ]]`
	// ou `local` quebraria em dash.
	const texto = await ler(script);

	assert.match(texto, /^#!\/bin\/sh/);
	assert.doesNotMatch(texto, /\[\[/, "use [ ] em vez de [[ ]]");
	assert.doesNotMatch(texto, /^\s*local /m, "`local` nao e POSIX");
});

// --- o workflow -------------------------------------------------------------

test("o workflow roda nos testes e no push para master", async () => {
	const texto = await ler(workflow);

	assert.match(texto, /branches:\s*\[master\]/);
	assert.match(texto, /pull_request:/);
	assert.match(texto, /workflow_dispatch:/);
});

test("o deploy depende dos testes e da imagem, nessa ordem", async () => {
	const texto = await ler(workflow);

	// A cadeia `testes -> imagem -> deploy` e o que garante que nada sobe sem
	// ter passado na suite.
	const imagem = texto.slice(texto.indexOf("  imagem:"), texto.indexOf("  deploy:"));
	const deploy = texto.slice(texto.indexOf("  deploy:"));

	assert.match(imagem, /needs:\s*testes/);
	assert.match(deploy, /needs:\s*imagem/);
});

test("o deploy so roda na master, nunca em pull request", async () => {
	const texto = await ler(workflow);
	const deploy = texto.slice(texto.indexOf("  deploy:"));

	assert.match(deploy, /github\.event_name != 'pull_request'/);
	assert.match(deploy, /github\.ref == 'refs\/heads\/master'/);
});

test("os testes rodam com Postgres de verdade", async () => {
	const texto = await ler(workflow);
	const testes = texto.slice(texto.indexOf("  testes:"), texto.indexOf("  imagem:"));

	// Sem banco, 76 testes sao pulados e um deles falha: o job ficaria verde
	// sem ter testado as rotas.
	assert.match(testes, /services:/);
	assert.match(testes, /image:\s*postgres:17/);
	assert.match(testes, /DATABASE_URL:/);
	assert.match(testes, /prisma:deploy/);
});

test("o workflow roda lint e tipos antes dos testes", async () => {
	const texto = await ler(workflow);
	const testes = texto.slice(texto.indexOf("  testes:"), texto.indexOf("  imagem:"));

	assert.match(testes, /npm run lint/);
	assert.match(testes, /npm run typecheck/);
	assert.match(testes, /npm test/);
});

test("a imagem so e publicada na master, com permissao de pacote", async () => {
	const texto = await ler(workflow);
	const imagem = texto.slice(texto.indexOf("  imagem:"), texto.indexOf("  deploy:"));

	assert.match(imagem, /packages:\s*write/);
	assert.match(imagem, /ghcr\.io/);
	assert.match(imagem, /push:\s*true/);
});

test("o job de deploy usa o environment de producao", async () => {
	const texto = await ler(workflow);
	const deploy = texto.slice(texto.indexOf("  deploy:"));

	// Segredo no escopo do repositorio fica visivel a qualquer job; o
	// environment restringe quem pode ler.
	assert.match(deploy, /environment:\s*production/);
});

test("nenhum segredo e interpolado dentro de um script", async () => {
	const texto = await ler(workflow);

	// `${{ secrets.X }}` dentro de `run:` vira codigo shell e o valor aparece
	// em log de erro. Segredo vai por `env:` e o script le a variavel.
	const blocosRun = [...texto.matchAll(/run:\s*\|([\s\S]*?)(?=\n\s{0,6}\S|\n\n)/g)].map((m) => m[1]);

	for (const bloco of blocosRun) {
		assert.ok(!bloco.includes("secrets."), "segredo interpolado no corpo do run");
	}
});

test("o deploy dispara o webhook do Coolify com POST e Bearer", async () => {
	const texto = await ler(workflow);
	const deploy = texto.slice(texto.indexOf("  deploy:"));

	assert.match(deploy, /COOLIFY_WEBHOOK/);
	assert.match(deploy, /COOLIFY_TOKEN/);
	assert.match(deploy, /--request POST/);
	assert.match(deploy, /Authorization: Bearer \$COOLIFY_TOKEN/);
	assert.match(deploy, /--max-time 30/);
});

test("o workflow nao usa mais SSH nem o script antigo de deploy", async () => {
	const texto = await ler(workflow);

	// O Coolify e quem troca o container. Manter os dois caminhos faria o
	// mesmo push tentar atualizar a producao duas vezes.
	assert.doesNotMatch(texto, /DEPLOY_SSH_KEY/);
	assert.doesNotMatch(texto, /DEPLOY_HOST/);
	assert.doesNotMatch(texto, /ssh-keyscan/);
	assert.doesNotMatch(texto, /\.\/scripts\/deploy\.sh/);
});

test("o caminho da imagem evita maiuscula", async () => {
	const texto = await ler(workflow);

	// O GHCR recusa nome com maiuscula e `github.repository` preserva a caixa
	// do dono ("Geracao-Zine").
	assert.match(texto, /ghcr\.io\/geracao-zine\/geracao-zine/);
	assert.ok(!/\$\{\{\s*github\.repository\s*\}\}/.test(texto), "github.repository tem maiuscula");
});

test("o job de deploy falha cedo se faltar segredo do Coolify, com mensagem util", async () => {
	const texto = await ler(workflow);
	const deploy = texto.slice(texto.indexOf("  deploy:"));

	// Sem isso, o primeiro push de quem ainda nao configurou o environment
	// morre num `curl` com 401 e nenhuma pista de qual segredo falta.
	assert.match(deploy, /Confere a configuracao/);
	assert.match(deploy, /COOLIFY_WEBHOOK/);
	assert.match(deploy, /COOLIFY_TOKEN/);
	assert.match(deploy, /::error::Segredos ausentes/);
});

test("o script antigo continua no repositorio como fallback manual", () => {
	// Quem nao usa Coolify ainda pode seguir o roteiro com Nginx e rodar o
	// script na VPS; o workflow e que nao o chama mais.
	assert.ok(existsSync(script), "scripts/deploy.sh precisa continuar existindo");
});

test("o README documenta a configuracao do Coolify", async () => {
	const texto = await ler(join(raiz, "README.md"));

	assert.match(texto, /Deploy com Coolify/);
	assert.match(texto, /Docker Image/);
	assert.match(texto, /COOLIFY_WEBHOOK/);
	assert.match(texto, /COOLIFY_TOKEN/);
	assert.match(texto, /ghcr\.io\/geracao-zine\/geracao-zine/);
});
