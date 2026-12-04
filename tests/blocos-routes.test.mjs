import assert from "node:assert/strict";
import { aceiteLegal } from "./helpers/aceite-legal.mjs";
import { after, before, beforeEach, test } from "node:test";

process.env.JWT_SECRET = "segredo-de-teste-com-mais-de-32-caracteres!!";

const blocos = await import("../src/app/api/blocos/route.ts");
const detalhe = await import("../src/app/api/blocos/[id]/route.ts");
const { SESSION_COOKIE, signSessionToken } = await import("../src/lib/session.ts");

const BASE = "http://localhost:3000";
const DATABASE_URL = process.env.DATABASE_URL;
const semBanco = !DATABASE_URL;

const CONTEUDO = {
	version: 1,
	blocks: [
		{
			id: "block-1",
			kind: "title",
			text: "Bloco guardado",
			x: 10,
			y: 20,
			width: 120,
			height: 40,
			font: "geistSans",
			size: 18,
			color: 0.1,
			align: "left",
			z: 0,
			locked: false,
		},
	],
	shapes: [],
};

function pedidoLista(cookie) {
	return new Request(`${BASE}/api/blocos`, {
		headers: cookie ? { cookie } : {},
	});
}

function pedidoCria(body, cookie, headers = {}) {
	return new Request(`${BASE}/api/blocos`, {
		method: "POST",
		headers: {
			"content-type": "application/json",
			host: "localhost:3000",
			...(cookie ? { cookie } : {}),
			...headers,
		},
		body: typeof body === "string" ? body : JSON.stringify(body),
	});
}

function pedidoDetalhe(id, cookie, init = {}) {
	return new Request(`${BASE}/api/blocos/${id}`, {
		...init,
		headers: {
			host: "localhost:3000",
			...(cookie ? { cookie } : {}),
			...(init.headers ?? {}),
		},
	});
}

// --- rotas que nao dependem do banco ----------------------------------------

test("listar sem sessao responde 401", async () => {
	const response = await blocos.GET(pedidoLista(null));

	assert.equal(response.status, 401);
	assert.equal((await response.json()).error, "nao_autenticado");
});

test("listar com token invalido responde 401", async () => {
	const response = await blocos.GET(pedidoLista(`${SESSION_COOKIE}=token-forjado`));

	assert.equal(response.status, 401);
	assert.equal((await response.json()).error, "sessao_invalida");
});

test("criar sem sessao responde 401", async () => {
	const response = await blocos.POST(
		pedidoCria({ name: "Conjunto", content: CONTEUDO }, null)
	);

	assert.equal(response.status, 401);
});

test("criar recusa JSON invalido com 400", async () => {
	const response = await blocos.POST(pedidoCria("{nao-e-json", null));

	assert.equal(response.status, 400);
	assert.equal((await response.json()).error, "json_invalido");
});

test("criar recusa origem estrangeira com 403", async () => {
	const response = await blocos.POST(
		pedidoCria({ name: "Conjunto", content: CONTEUDO }, null, {
			origin: "https://site-malicioso.com",
		})
	);

	assert.equal(response.status, 403);
	assert.equal((await response.json()).error, "origem_invalida");
});

test("apagar sem sessao responde 401", async () => {
	const response = await detalhe.DELETE(
		pedidoDetalhe("qualquer-id", null, { method: "DELETE" }),
		{ params: Promise.resolve({ id: "qualquer-id" }) }
	);

	assert.equal(response.status, 401);
});

// --- rotas com Postgres real ------------------------------------------------

if (semBanco) {
	test("API de blocos com banco (pulada: DATABASE_URL ausente)", { skip: true }, () => {});
} else {
	const { PrismaPg } = await import("@prisma/adapter-pg");
	const { PrismaClient } = await import("../src/generated/prisma/client.ts");

	const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: DATABASE_URL }) });

	const DONO = "dono@teste-bloco.local";
	const OUTRO = "outro@teste-bloco.local";
	const SUFIXO = "@teste-bloco.local";

	const limpar = () => db.user.deleteMany({ where: { email: { endsWith: SUFIXO } } });

	async function criarUsuario(email) {
		return db.user.create({
			data: {
				email,
				name: email,
				googleId: `sub-${email}`,
				...aceiteLegal(),
			},
		});
	}

	let dono;
	let outro;
	let cookieDono;
	let cookieOutro;

	before(async () => {
		await limpar();
		dono = await criarUsuario(DONO);
		outro = await criarUsuario(OUTRO);
		cookieDono = `${SESSION_COOKIE}=${await signSessionToken({ userId: dono.id, email: DONO })}`;
		cookieOutro = `${SESSION_COOKIE}=${await signSessionToken({ userId: outro.id, email: OUTRO })}`;
	});

	beforeEach(async () => {
		await db.savedBlock.deleteMany({ where: { owner: { email: { endsWith: SUFIXO } } } });
	});

	after(async () => {
		await db.savedBlock.deleteMany({ where: { owner: { email: { endsWith: SUFIXO } } } });
		await limpar();
		await db.$disconnect();
	});

	async function criarBloco(body = {}, cookie = cookieDono) {
		const response = await blocos.POST(
			pedidoCria({ name: "Conjunto", content: CONTEUDO, ...body }, cookie)
		);

		return { response, corpo: await response.json() };
	}

	test("criar devolve 201 e grava o bloco do dono da sessao", async () => {
		const { response, corpo } = await criarBloco({ ownerId: outro.id });

		assert.equal(response.status, 201);
		assert.equal(corpo.bloco.name, "Conjunto");
		assert.deepEqual(corpo.bloco.content, CONTEUDO);

		const gravado = await db.savedBlock.findUniqueOrThrow({
			where: { id: corpo.bloco.id },
		});

		assert.equal(gravado.ownerId, dono.id, "o ownerId do corpo nao pode valer");
		assert.equal(gravado.contentVersion, 1);
	});

	test("CRITERIO: bloco salvo aparece para o mesmo usuario em outro zine", async () => {
		const { corpo } = await criarBloco({ name: "Para reutilizar" });

		const primeiro = await (await blocos.GET(pedidoLista(cookieDono))).json();
		const segundo = await (await blocos.GET(pedidoLista(cookieDono))).json();

		assert.equal(primeiro.blocos[0].id, corpo.bloco.id);
		assert.equal(segundo.blocos[0].id, corpo.bloco.id);
	});

	test("lista nao mostra o bloco de outra conta", async () => {
		const { corpo } = await criarBloco();

		const doOutro = await (await blocos.GET(pedidoLista(cookieOutro))).json();

		assert.equal(
			doOutro.blocos.some((bloco) => bloco.id === corpo.bloco.id),
			false
		);
	});

	test("criar recusa conjunto vazio", async () => {
		const { response, corpo } = await criarBloco({
			content: { version: 1, blocks: [], shapes: [] },
		});

		assert.equal(response.status, 400);
		assert.equal(corpo.error, "conteudo_invalido");
	});

	test("criar recusa nome vazio ou longo demais", async () => {
		const vazio = await criarBloco({ name: "   " });
		const longo = await criarBloco({ name: "x".repeat(81) });

		assert.equal(vazio.response.status, 400);
		assert.equal(vazio.corpo.error, "nome_ausente");
		assert.equal(longo.response.status, 400);
		assert.equal(longo.corpo.error, "nome_longo");
	});

	test("dono apaga o proprio bloco", async () => {
		const { corpo } = await criarBloco();

		const response = await detalhe.DELETE(
			pedidoDetalhe(corpo.bloco.id, cookieDono, { method: "DELETE" }),
			{ params: Promise.resolve({ id: corpo.bloco.id }) }
		);

		assert.equal(response.status, 204);
		assert.equal(
			await db.savedBlock.findUnique({ where: { id: corpo.bloco.id } }),
			null
		);
	});

	test("CRITERIO: dono nao apaga bloco de outra conta", async () => {
		const { corpo } = await criarBloco();

		const response = await detalhe.DELETE(
			pedidoDetalhe(corpo.bloco.id, cookieOutro, { method: "DELETE" }),
			{ params: Promise.resolve({ id: corpo.bloco.id }) }
		);

		assert.equal(response.status, 404);

		const aindaExiste = await db.savedBlock.findUnique({
			where: { id: corpo.bloco.id },
		});

		assert.ok(aindaExiste, "o bloco alheio nao pode ser apagado");
	});

	test("id fora do formato uuid responde 404, nao 500", async () => {
		const response = await detalhe.DELETE(
			pedidoDetalhe("nao-e-um-uuid", cookieDono, { method: "DELETE" }),
			{ params: Promise.resolve({ id: "nao-e-um-uuid" }) }
		);

		assert.equal(response.status, 404);
		assert.equal((await response.json()).error, "bloco_nao_encontrado");
	});
}
