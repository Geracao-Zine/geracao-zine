import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";

process.env.JWT_SECRET = "segredo-de-teste-com-mais-de-32-caracteres!!";

const autores = await import("../src/app/api/autores/[id]/route.ts");
const zines = await import("../src/app/api/zines/route.ts");
const { SESSION_COOKIE, signSessionToken } = await import("../src/lib/session.ts");

const BASE = "http://localhost:3000";
const DATABASE_URL = process.env.DATABASE_URL;
const semBanco = !DATABASE_URL;

const CONTEUDO = { version: 1, cover: { title: "Teste" }, doc: { pages: [] } };

function pedidoPerfil(id, cookie) {
	return new Request(`${BASE}/api/autores/${id}`, {
		headers: { host: "localhost:3000", ...(cookie ? { cookie } : {}) },
	});
}

function contexto(id) {
	return { params: Promise.resolve({ id }) };
}

// --- rotas que nao dependem do banco ----------------------------------------

test("perfil com id fora do formato de uuid responde 404", async () => {
	const response = await autores.GET(pedidoPerfil("nao-e-uuid", null), contexto("nao-e-uuid"));

	assert.equal(response.status, 404);
	assert.equal((await response.json()).error, "autor_nao_encontrado");
});

test("perfil com token invalido responde 401, nao visitante", async () => {
	const response = await autores.GET(
		pedidoPerfil("00000000-0000-0000-0000-000000000000", `${SESSION_COOKIE}=token-forjado`),
		contexto("00000000-0000-0000-0000-000000000000")
	);

	// Engolir o token forjado faria um cookie invalido passar por visitante.
	assert.equal(response.status, 401);
});

// --- rotas com Postgres real ------------------------------------------------

if (semBanco) {
	test("API de perfis com banco (pulada: DATABASE_URL ausente)", { skip: true }, () => {});
} else {
	const { PrismaPg } = await import("@prisma/adapter-pg");
	const { PrismaClient } = await import("../src/generated/prisma/client.ts");

	const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: DATABASE_URL }) });

	const AUTORA = "autora@teste-perfil.local";
	const LEITOR = "leitor@teste-perfil.local";

	let autora;
	let leitor;
	let cookieAutora;
	let cookieLeitor;

	before(async () => {
		await db.user.deleteMany({ where: { email: { endsWith: "@teste-perfil.local" } } });
		autora = await db.user.create({ data: { email: AUTORA, name: "Autora Teste", googleId: `sub-${AUTORA}` } });
		leitor = await db.user.create({ data: { email: LEITOR, name: "Leitor Teste", googleId: `sub-${LEITOR}` } });
		cookieAutora = `${SESSION_COOKIE}=${await signSessionToken({ userId: autora.id, email: AUTORA })}`;
		cookieLeitor = `${SESSION_COOKIE}=${await signSessionToken({ userId: leitor.id, email: LEITOR })}`;
	});

	beforeEach(async () => {
		await db.zine.deleteMany({ where: { owner: { email: { endsWith: "@teste-perfil.local" } } } });
	});

	after(async () => {
		await db.zine.deleteMany({ where: { owner: { email: { endsWith: "@teste-perfil.local" } } } });
		await db.user.deleteMany({ where: { email: { endsWith: "@teste-perfil.local" } } });
		await db.$disconnect();
	});

	async function criarZine(titulo, visibility) {
		await db.zine.create({
			data: { ownerId: autora.id, title: titulo, visibility, content: CONTEUDO, contentVersion: 1 },
		});
	}

	async function pedirPerfil(id, cookie) {
		const response = await autores.GET(pedidoPerfil(id, cookie), contexto(id));

		return { response, corpo: await response.json() };
	}

	test("perfil sem sessao responde 200 e lista so zine publico", async () => {
		await criarZine("Publicado", "public");
		await criarZine("Rascunho", "private");

		const { response, corpo } = await pedirPerfil(autora.id, null);

		assert.equal(response.status, 200);
		assert.equal(corpo.autor.name, "Autora Teste");
		assert.deepEqual(corpo.autor.zines.map((z) => z.title), ["Publicado"]);
		assert.equal(corpo.eu, false, "sem sessao ninguem e o dono");
	});

	test("o perfil nunca devolve o email do autor", async () => {
		const { corpo } = await pedirPerfil(autora.id, null);

		const texto = JSON.stringify(corpo);

		assert.ok(!texto.includes(AUTORA), "email do autor nao e dado publico");
	});

	test("a lista de zines nao expoe ownerId", async () => {
		await criarZine("Publicado", "public");

		const { corpo } = await pedirPerfil(autora.id, null);

		assert.equal(corpo.autor.zines[0].ownerId, undefined);
		assert.equal(typeof corpo.autor.zines[0].author.id, "string", "o id do autor vai dentro de author");
	});

	test("quem pede o proprio perfil recebe eu = true", async () => {
		const { corpo } = await pedirPerfil(autora.id, cookieAutora);

		assert.equal(corpo.eu, true);
	});

	test("outra pessoa vendo o perfil recebe eu = false", async () => {
		const { corpo } = await pedirPerfil(autora.id, cookieLeitor);

		assert.equal(corpo.eu, false, "eu nunca pode vir de id do cliente");
	});

	test("perfil de conta existente sem zine publico responde 200 com lista vazia", async () => {
		await criarZine("Rascunho", "private");

		const { response, corpo } = await pedirPerfil(autora.id, null);

		assert.equal(response.status, 200, "perfil sem nada publicado ainda e um perfil");
		assert.deepEqual(corpo.autor.zines, []);
	});

	test("conta que nao existe responde 404", async () => {
		const { response } = await pedirPerfil("00000000-0000-0000-0000-000000000000", null);

		assert.equal(response.status, 404);
	});

	test("os zines do perfil carregam o id do autor para a tag virar link", async () => {
		await criarZine("Publicado", "public");

		const { corpo } = await pedirPerfil(autora.id, null);

		assert.equal(corpo.autor.zines[0].author.id, autora.id);
	});

	test("a biblioteca publica tambem expoe o id do autor", async () => {
		await criarZine("Publicado", "public");

		const corpo = await (await zines.GET(new Request(`${BASE}/api/zines?scope=public`))).json();

		assert.equal(corpo.zines[0].author.id, autora.id);
	});
}
