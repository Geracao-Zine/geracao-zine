import assert from "node:assert/strict";
import { aceiteLegal } from "./helpers/aceite-legal.mjs";
import { after, before, beforeEach, test } from "node:test";

process.env.JWT_SECRET = "segredo-de-teste-com-mais-de-32-caracteres!!";

const autores = await import("../src/app/api/autores/[id]/route.ts");
const seguir = await import("../src/app/api/autores/[id]/follow/route.ts");
const seguidores = await import("../src/app/api/autores/[id]/followers/route.ts");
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
		autora = await db.user.create({ data: { email: AUTORA, name: "Autora Teste", googleId: `sub-${AUTORA}`, ...aceiteLegal() } });
		leitor = await db.user.create({ data: { email: LEITOR, name: "Leitor Teste", googleId: `sub-${LEITOR}`, ...aceiteLegal() } });
		cookieAutora = `${SESSION_COOKIE}=${await signSessionToken({ userId: autora.id, email: AUTORA })}`;
		cookieLeitor = `${SESSION_COOKIE}=${await signSessionToken({ userId: leitor.id, email: LEITOR })}`;
	});

	beforeEach(async () => {
		await db.zine.deleteMany({ where: { owner: { email: { endsWith: "@teste-perfil.local" } } } });
		await db.follow.deleteMany({
			where: {
				OR: [
					{ followerId: { in: [autora.id, leitor.id] } },
					{ followingId: { in: [autora.id, leitor.id] } },
				],
			},
		});
		// Os campos de perfil mudam de teste para teste; a limpeza evita que um
		// handle ou um perfil desligado de um caso vaze para o seguinte.
		await db.user.updateMany({
			where: { email: { endsWith: "@teste-perfil.local" } },
			data: { displayName: null, bio: null, username: null, profilePublic: true },
		});
	});

	after(async () => {
		await db.zine.deleteMany({ where: { owner: { email: { endsWith: "@teste-perfil.local" } } } });
		await db.follow.deleteMany({
			where: {
				OR: [
					{ followerId: { in: [autora.id, leitor.id] } },
					{ followingId: { in: [autora.id, leitor.id] } },
				],
			},
		});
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

	test("perfil com id fora do formato de uuid responde 404", async () => {
		// Id que nao e uuid vira busca por handle, e handle mora no banco:
		// sem Postgres a consulta estourava e o 404 virava 500.
		const { response, corpo } = await pedirPerfil("nao-e-uuid", null);

		assert.equal(response.status, 404);
		assert.equal(corpo.error, "autor_nao_encontrado");
	});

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

	// --- Fase 10: handle, bio e perfil desligado -------------------------

	test("perfil responde pelo handle e pelo uuid", async () => {
		await db.user.update({ where: { id: autora.id }, data: { username: "autora-teste" } });

		const porHandle = await pedirPerfil("@autora-teste", null);
		const porUuid = await pedirPerfil(autora.id, null);

		assert.equal(porHandle.response.status, 200);
		assert.equal(porHandle.corpo.autor.id, autora.id);
		assert.equal(porUuid.corpo.autor.id, autora.id, "link antigo por uuid continua valendo");
	});

	test("o handle sai no payload do perfil e na tag do zine", async () => {
		await db.user.update({ where: { id: autora.id }, data: { username: "autora-teste" } });
		await criarZine("Publicado", "public");

		const { corpo } = await pedirPerfil("@autora-teste", null);

		assert.equal(corpo.autor.username, "autora-teste");
		assert.equal(corpo.autor.zines[0].author.username, "autora-teste");
	});

	test("handle que nao existe responde 404", async () => {
		const { response } = await pedirPerfil("@ninguem-aqui", null);

		assert.equal(response.status, 404);
	});

	test("o nome escolhido no perfil vence o nome da conta", async () => {
		await db.user.update({ where: { id: autora.id }, data: { displayName: "Nome Escolhido" } });

		const { corpo } = await pedirPerfil(autora.id, null);

		assert.equal(corpo.autor.name, "Nome Escolhido");
	});

	test("a bio aparece no perfil publico", async () => {
		await db.user.update({ where: { id: autora.id }, data: { bio: "Faco zines de rua." } });

		const { corpo } = await pedirPerfil(autora.id, null);

		assert.equal(corpo.autor.bio, "Faco zines de rua.");
	});

	test("perfil desligado responde 404 para terceiros", async () => {
		await db.user.update({ where: { id: autora.id }, data: { profilePublic: false } });

		const semSessao = await pedirPerfil(autora.id, null);
		const outroLeitor = await pedirPerfil(autora.id, cookieLeitor);

		assert.equal(semSessao.response.status, 404);
		assert.equal(outroLeitor.response.status, 404, "desligado some para todo mundo menos o dono");
	});

	test("o dono continua vendo o proprio perfil desligado", async () => {
		await db.user.update({ where: { id: autora.id }, data: { profilePublic: false } });

		const { response, corpo } = await pedirPerfil(autora.id, cookieAutora);

		// Sem isto, desligar trancaria a unica tela onde da para religar.
		assert.equal(response.status, 200);
		assert.equal(corpo.eu, true);
	});

	test("perfil desligado tira o link da tag, mas mantem o credito", async () => {
		await db.user.update({ where: { id: autora.id }, data: { profilePublic: false } });
		await criarZine("Publicado", "public");

		const corpo = await (await zines.GET(new Request(`${BASE}/api/zines?scope=public`))).json();
		const autor = corpo.zines[0].author;

		// Some o perfil, nao o zine: o nome continua creditando a autoria.
		assert.equal(autor.id, null, "sem id a tag do card vira texto");
		assert.equal(autor.username, null, "sem handle a tag nao tem endereco");
		assert.equal(autor.name, "Autora Teste");
	});

	test("o dono ve os proprios rascunhos no seu perfil", async () => {
		await criarZine("Publicado", "public");
		await criarZine("Rascunho", "private");

		const proprio = await pedirPerfil(autora.id, cookieAutora);
		const outro = await pedirPerfil(autora.id, cookieLeitor);

		assert.deepEqual(
			proprio.corpo.autor.zines.map((z) => z.title).sort(),
			["Publicado", "Rascunho"],
			"o dono ve os rascunhos na propria visita"
		);
		assert.deepEqual(outro.corpo.autor.zines.map((z) => z.title), ["Publicado"]);
	});

	test("seguir atualiza as contagens e a lista de seguidores", async () => {
		await db.zine.create({
			data: {
				ownerId: leitor.id,
				title: "Arte do leitor",
				visibility: "public",
				content: CONTEUDO,
				contentVersion: 1,
			},
		});

		const resposta = await seguir.POST(
			new Request(`${BASE}/api/autores/${autora.id}/follow`, {
				method: "POST",
				headers: { host: "localhost:3000", cookie: cookieLeitor },
			}),
			contexto(autora.id)
		);
		const estado = await resposta.json();

		assert.equal(resposta.status, 200);
		assert.deepEqual(estado, { following: true, followersCount: 1, followingCount: 0 });

		const semSessao = await pedirPerfil(autora.id, null);
		const doLeitor = await pedirPerfil(autora.id, cookieLeitor);

		assert.equal(semSessao.corpo.autor.followersCount, 1);
		assert.equal(semSessao.corpo.autor.following, false, "visita anonima nao segue");
		assert.equal(doLeitor.corpo.autor.following, true);

		const lista = await seguidores.GET(
			new Request(`${BASE}/api/autores/${autora.id}/followers`, {
				headers: { host: "localhost:3000" },
			}),
			contexto(autora.id)
		);
		const conexoes = (await lista.json()).conexoes;

		assert.equal(lista.status, 200);
		assert.equal(conexoes[0].name, "Leitor Teste");
		assert.equal(conexoes[0].zinesCount, 1);

		const desfazer = await seguir.DELETE(
			new Request(`${BASE}/api/autores/${autora.id}/follow`, {
				method: "DELETE",
				headers: { host: "localhost:3000", cookie: cookieLeitor },
			}),
			contexto(autora.id)
		);

		assert.deepEqual(await desfazer.json(), { following: false, followersCount: 0, followingCount: 0 });
	});
}
