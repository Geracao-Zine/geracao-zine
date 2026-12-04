import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("..", import.meta.url));

function ler(rel) {
	return readFileSync(join(raiz, rel), "utf8");
}

const { alternarFavorito } = await import("../src/lib/zines/client.ts");

const modal = ler("src/components/AvisoLogin/index.tsx");
const biblioteca = ler("src/components/BibliotecaDaHome/index.tsx");
const detalhe = ler("src/app/Library/[id]/page.tsx");

function resposta(corpo, status = 200) {
	if (status === 204) {
		return new Response(null, { status });
	}

	return new Response(JSON.stringify(corpo), {
		status,
		headers: { "content-type": "application/json" },
	});
}

function espiao(resultado) {
	const chamadas = [];
	const fetcher = async (url, init) => {
		chamadas.push({ url, init });

		if (resultado instanceof Error) {
			throw resultado;
		}

		return resultado;
	};

	return { fetcher, chamadas };
}

test("sessao ausente chega ao chamador como codigo, nao so como texto", async () => {
	// A tela precisa distinguir "nunca entrou" de "falhou por outro motivo": o
	// primeiro caso abre o modal de login, o segundo so mostra a mensagem.
	const { fetcher } = espiao(resposta({ error: "nao_autenticado" }, 401));

	const resultado = await alternarFavorito("z-1", true, fetcher);

	assert.equal(resultado.ok, false);
	assert.equal(resultado.codigo, "nao_autenticado");
});

test("sessao expirada tambem traz o codigo", async () => {
	const { fetcher } = espiao(resposta({ error: "sessao_invalida" }, 401));

	const resultado = await alternarFavorito("z-1", true, fetcher);

	assert.equal(resultado.ok, false);
	assert.equal(resultado.codigo, "sessao_invalida");
});

test("falha de rede nao se disfarca de sessao ausente", async () => {
	// Um erro de rede nao deve abrir o modal de login: a pessoa pode estar logada.
	const { fetcher } = espiao(new TypeError("fetch failed"));

	const resultado = await alternarFavorito("z-1", true, fetcher);

	assert.equal(resultado.ok, false);
	assert.equal(resultado.codigo, "rede");
});

test("favoritar com sessao continua devolvendo o estado", async () => {
	const { fetcher, chamadas } = espiao(resposta({ zine: { id: "z-1" } }));

	const resultado = await alternarFavorito("z-1", true, fetcher);

	assert.deepEqual(resultado, { ok: true, favorited: true });
	assert.equal(chamadas[0].init.method, "POST");
});

test("as duas telas checam a sessao antes de chamar a API", () => {
	// Sem a guarda, o visitante receberia 401 e leria "sua sessao expirou",
	// que e falso para quem nunca entrou.
	assert.match(
		biblioteca,
		/if \(sessao\.status !== "autenticado"\) \{\s*setPedindoLogin\(true\);/,
		"a lista de zines precisa abrir o modal antes do pedido",
	);
	assert.match(
		detalhe,
		/if \(sessao\.status !== "autenticado"\) \{\s*setPedindoLogin\(true\);/,
		"a pagina do zine precisa abrir o modal antes do pedido",
	);
});

test("as duas telas tratam a sessao que venceu durante o pedido", () => {
	for (const [nome, fonte] of [
		["biblioteca", biblioteca],
		["detalhe", detalhe],
	]) {
		assert.match(
			fonte,
			/resultado\.codigo === "nao_autenticado" \|\| resultado\.codigo === "sessao_invalida"/,
			`${nome} precisa abrir o modal quando a API recusa a sessao`,
		);
	}
});

test("as duas telas renderizam o modal", () => {
	for (const [nome, fonte] of [
		["biblioteca", biblioteca],
		["detalhe", detalhe],
	]) {
		assert.match(fonte, /<AvisoLogin onFechar=\{\(\) => setPedindoLogin\(false\)\} \/>/, nome);
	}
});

test("o modal e um dialogo modal de verdade", () => {
	// Sem aria-modal e role=dialog, o leitor de tela continuaria anunciando a
	// pagina atras do aviso.
	assert.match(modal, /role="dialog"/);
	assert.match(modal, /aria-modal="true"/);
	assert.match(modal, /aria-labelledby="aviso-login-titulo"/);
	assert.match(modal, /aria-describedby="aviso-login-descricao"/);
	assert.match(modal, /id="aviso-login-titulo"/);
	assert.match(modal, /id="aviso-login-descricao"/);
});

test("o modal fecha pelo Esc, pelo X e pelo clique fora", () => {
	assert.match(modal, /evento\.key === "Escape"/);
	assert.match(modal, /aria-label="Fechar aviso"/);
	// O clique no cartao nao pode borbulhar e fechar o modal.
	assert.match(modal, /onClick=\{\(evento\) => evento\.stopPropagation\(\)\}/);
});

test("o foco fica preso no modal e volta ao sair", () => {
	assert.match(modal, /evento\.key !== "Tab"/);
	assert.match(modal, /anterior\.current\?\.focus\(\)/);
});

test("o modal oferece o login com Google", () => {
	// O pedido era um botao "Entrar com Google"; reaproveitar `BotaoEntrar`
	// garante que o fluxo do GIS, com prazo e mensagens, seja o mesmo da navbar.
	assert.match(modal, /import BotaoEntrar from "@\/components\/BotaoEntrar"/);
	assert.match(modal, /<BotaoEntrar onNavegar=\{onFechar\} \/>/);
});

test("o modal diz que nao esta logado, e nao que a sessao expirou", () => {
	assert.match(modal, /Você não está logado/);
	assert.ok(
		!/sessao expirou/i.test(modal),
		"quem nunca entrou nao teve sessao para expirar",
	);
});
