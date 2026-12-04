import { test } from "node:test";
import assert from "node:assert/strict";

const {
	MENSAGEM_FALHA_BLOCOS,
	excluirBlocoSalvo,
	listarBlocosSalvos,
	mensagemDeErroBloco,
	salvarBlocoSalvo,
} = await import("../src/lib/blocos/client.ts");

const CONTEUDO = {
	version: 1,
	blocks: [
		{
			id: "block-1",
			kind: "text",
			text: "Guardado",
			x: 10,
			y: 20,
			width: 120,
			height: 40,
			font: "geistSans",
			size: 14,
			color: 0,
			align: "left",
			z: 0,
			locked: false,
		},
	],
	shapes: [],
};

const BLOCO = {
	id: "bloco-1",
	name: "Conjunto",
	content: CONTEUDO,
	createdAt: "2026-12-04T12:00:00.000Z",
	updatedAt: "2026-12-04T12:00:00.000Z",
};

function resposta(corpo, status = 200) {
	return new Response(JSON.stringify(corpo), {
		status,
		headers: { "content-type": "application/json" },
	});
}

test("lista le os blocos e descarta itens malformados", async () => {
	const resultado = await listarBlocosSalvos(async () =>
		resposta({ blocos: [BLOCO, { id: "sem-conteudo" }, null] })
	);

	assert.equal(resultado.ok, true);
	assert.equal(resultado.blocos.length, 1);
	assert.equal(resultado.blocos[0].name, "Conjunto");
	assert.deepEqual(resultado.blocos[0].content, CONTEUDO);
});

test("lista sem sessao devolve a mensagem de login", async () => {
	const resultado = await listarBlocosSalvos(async () =>
		resposta({ error: "nao_autenticado" }, 401)
	);

	assert.deepEqual(resultado, {
		ok: false,
		motivo: "Entre na sua conta para usar a biblioteca de blocos.",
	});
});

test("lista com resposta fora do formato cai no erro generico", async () => {
	const resultado = await listarBlocosSalvos(async () => resposta({ blocos: "nao-e-lista" }));

	assert.deepEqual(resultado, { ok: false, motivo: MENSAGEM_FALHA_BLOCOS });
});

test("salvar envia nome e conteudo e devolve o bloco criado", async () => {
	let recebido;
	const resultado = await salvarBlocoSalvo("Conjunto", CONTEUDO, async (url, init) => {
		recebido = { url, init, body: JSON.parse(init.body) };

		return resposta({ bloco: BLOCO }, 201);
	});

	assert.equal(recebido.url, "/api/blocos");
	assert.equal(recebido.init.method, "POST");
	assert.deepEqual(recebido.body, { name: "Conjunto", content: CONTEUDO });
	assert.equal(resultado.ok, true);
	assert.equal(resultado.bloco.id, "bloco-1");
});

test("salvar devolve o motivo quando a API recusa", async () => {
	const resultado = await salvarBlocoSalvo("", CONTEUDO, async () =>
		resposta({ error: "nome_ausente" }, 400)
	);

	assert.deepEqual(resultado, {
		ok: false,
		motivo: "Dê um nome ao conjunto antes de salvar.",
	});
});

test("excluir chama a rota do bloco e aceita 204 sem corpo", async () => {
	let recebido;
	const resultado = await excluirBlocoSalvo("bloco-1", async (url, init) => {
		recebido = { url, init };

		return new Response(null, { status: 204 });
	});

	assert.equal(recebido.url, "/api/blocos/bloco-1");
	assert.equal(recebido.init.method, "DELETE");
	assert.deepEqual(resultado, { ok: true });
});

test("mensagem desconhecida cai no texto generico", () => {
	assert.equal(mensagemDeErroBloco("outro_erro"), MENSAGEM_FALHA_BLOCOS);
});
