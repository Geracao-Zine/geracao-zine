import assert from "node:assert/strict";
import { aceiteLegal } from "./helpers/aceite-legal.mjs";
import { after, before, beforeEach, test } from "node:test";

process.env.JWT_SECRET = "segredo-de-teste-com-mais-de-32-caracteres!!";

const eu = await import("../src/app/api/autores/eu/route.ts");
const { SESSION_COOKIE, signSessionToken } = await import("../src/lib/session.ts");

const BASE = "http://localhost:3000";
const DATABASE_URL = process.env.DATABASE_URL;
const semBanco = !DATABASE_URL;

const CABECALHOS = { host: "localhost:3000", "content-type": "application/json" };

function pedido(metodo, corpo, cookie) {
	return new Request(`${BASE}/api/autores/eu`, {
		method: metodo,
		headers: { ...CABECALHOS, ...(cookie ? { cookie } : {}) },
		body: corpo === undefined ? undefined : JSON.stringify(corpo),
	});
}

// --- rotas que nao dependem do banco ----------------------------------------

test("editar sem sessao responde 401", async () => {
	const response = await eu.PATCH(pedido("PATCH", { bio: "oi" }, null));

	assert.equal(response.status, 401);
	assert.equal((await response.json()).error, "nao_autenticado");
});

test("ler o perfil proprio sem sessao responde 401", async () => {
	const response = await eu.GET(pedido("GET", undefined, null));

	assert.equal(response.status, 401);
});

test("editar de outra origem responde 403", async () => {
	const request = new Request(`${BASE}/api/autores/eu`, {
		method: "PATCH",
		headers: { ...CABECALHOS, origin: "https://site-malicioso.example" },
		body: JSON.stringify({ bio: "oi" }),
	});

	const response = await eu.PATCH(request);

	assert.equal(response.status, 403);
	assert.equal((await response.json()).error, "origem_invalida");
});

test("corpo que nao e JSON responde 400", async () => {
	const request = new Request(`${BASE}/api/autores/eu`, {
		method: "PATCH",
		headers: CABECALHOS,
		body: "isto-nao-e-json",
	});

	const response = await eu.PATCH(request);

	assert.equal(response.status, 400);
	assert.equal((await response.json()).error, "json_invalido");
});

// --- rotas com Postgres real ------------------------------------------------

if (semBanco) {
	test("API de edicao do perfil com banco (pulada: DATABASE_URL ausente)", { skip: true }, () => {});
} else {
	const { PrismaPg } = await import("@prisma/adapter-pg");
	const { PrismaClient } = await import("../src/generated/prisma/client.ts");

	const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: DATABASE_URL }) });

	const DONA = "dona@teste-edicao.local";
	let dona;
	let cookieDona;

	before(async () => {
		await db.user.deleteMany({ where: { email: { endsWith: "@teste-edicao.local" } } });
		dona = await db.user.create({
			data: { email: DONA, name: "Nome do Google", googleId: `sub-${DONA}`, ...aceiteLegal() },
		});
		cookieDona = `${SESSION_COOKIE}=${await signSessionToken({ userId: dona.id, email: DONA })}`;
	});

	beforeEach(async () => {
		await db.user.update({
			where: { id: dona.id },
			data: { displayName: null, bio: null, username: null, profilePublic: true },
		});
	});

	after(async () => {
		await db.user.deleteMany({ where: { email: { endsWith: "@teste-edicao.local" } } });
		await db.$disconnect();
	});

	async function editar(corpo, cookie = cookieDona) {
		const response = await eu.PATCH(pedido("PATCH", corpo, cookie));

		return { response, corpo: await response.json() };
	}

	test("o dono grava nome, bio e handle", async () => {
		const { response, corpo } = await editar({
			displayName: "Dona Zine",
			bio: "Faco zines desde 2019.",
			username: "dona-zine",
		});

		assert.equal(response.status, 200);
		assert.equal(corpo.autor.displayName, "Dona Zine");
		assert.equal(corpo.autor.bio, "Faco zines desde 2019.");
		assert.equal(corpo.autor.username, "dona-zine");
		assert.equal(corpo.autor.name, "Dona Zine", "o nome publico segue o displayName");
	});

	test("o email so aparece na rota do dono", async () => {
		const { corpo } = await eu.GET(pedido("GET", undefined, cookieDona)).then(async (r) => ({
			corpo: await r.json(),
		}));

		assert.equal(corpo.autor.email, DONA);
	});

	test("editar um campo nao apaga os outros", async () => {
		await editar({ displayName: "Dona Zine", bio: "Bio original", username: "dona-zine" });
		await editar({ bio: "Bio nova" });

		const { corpo } = await editar({});

		assert.equal(corpo.autor.displayName, "Dona Zine");
		assert.equal(corpo.autor.username, "dona-zine");
		assert.equal(corpo.autor.bio, "Bio nova");
	});

	test("null limpa o campo e volta o nome do Google", async () => {
		await editar({ displayName: "Dona Zine", bio: "Bio" });

		const { corpo } = await editar({ displayName: null, bio: null });

		assert.equal(corpo.autor.displayName, null);
		assert.equal(corpo.autor.bio, null);
		assert.equal(corpo.autor.name, "Nome do Google", "sem displayName vale o nome da conta");
	});

	test("handle invalido responde 400 e nao grava", async () => {
		const { response, corpo } = await editar({ username: "Com Maiuscula" });

		assert.equal(response.status, 400);
		assert.equal(corpo.error, "username_invalido");

		const dono = await db.user.findUnique({ where: { id: dona.id }, select: { username: true } });

		assert.equal(dono.username, null);
	});

	test("handle curto e handle longo respondem 400", async () => {
		const curto = await editar({ username: "ab" });
		const longo = await editar({ username: `a${"b".repeat(30)}` });

		assert.equal(curto.response.status, 400);
		assert.equal(curto.corpo.error, "username_curto");
		assert.equal(longo.response.status, 400);
		assert.equal(longo.corpo.error, "username_longo");
	});

	test("handle reservado responde 400", async () => {
		const { response, corpo } = await editar({ username: "api" });

		assert.equal(response.status, 400);
		assert.equal(corpo.error, "username_reservado");
	});

	test("handle de outra conta responde 409", async () => {
		await editar({ username: "dona-zine" });

		const OUTRA = "outra@teste-edicao.local";
		const outra = await db.user.create({
			data: { email: OUTRA, name: "Outra", googleId: `sub-${OUTRA}`, ...aceiteLegal() },
		});
		const cookieOutra = `${SESSION_COOKIE}=${await signSessionToken({ userId: outra.id, email: OUTRA })}`;

		const { response, corpo } = await editar({ username: "dona-zine" }, cookieOutra);

		assert.equal(response.status, 409);
		assert.equal(corpo.error, "username_em_uso");

		await db.user.delete({ where: { id: outra.id } });
	});

	test("o dono pode manter o proprio handle", async () => {
		await editar({ username: "dona-zine" });

		const { response } = await editar({ username: "dona-zine", bio: "outra bio" });

		assert.equal(response.status, 200, "regravar o proprio handle nao e conflito");
	});

	test("nome longo demais responde 400", async () => {
		const { response, corpo } = await editar({ displayName: "x".repeat(61) });

		assert.equal(response.status, 400);
		assert.equal(corpo.error, "nome_longo");
	});

	test("bio longa demais responde 400", async () => {
		const { response, corpo } = await editar({ bio: "x".repeat(281) });

		assert.equal(response.status, 400);
		assert.equal(corpo.error, "bio_longo");
	});

	test("campo de tipo errado responde 400", async () => {
		const { response, corpo } = await editar({ profilePublic: "sim" });

		assert.equal(response.status, 400);
		assert.equal(corpo.error, "profile_public_invalido");
	});

	test("desligar o perfil mantem o dono vendo o proprio perfil", async () => {
		const desligado = await editar({ profilePublic: false });

		assert.equal(desligado.response.status, 200);
		assert.equal(desligado.corpo.autor.profilePublic, false);

		const leitura = await eu.GET(pedido("GET", undefined, cookieDona));

		assert.equal(leitura.status, 200, "o dono precisa da tela para religar");
	});

	test("o email nao vaza na leitura publica do perfil", async () => {
		const publico = await import("../src/app/api/autores/[id]/route.ts");
		const response = await publico.GET(
			new Request(`${BASE}/api/autores/${dona.id}`, { headers: { host: "localhost:3000" } }),
			{ params: Promise.resolve({ id: dona.id }) }
		);

		const texto = JSON.stringify(await response.json());

		assert.ok(!texto.includes(DONA), "email nunca sai na rota publica");
	});
}
