import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

process.env.JWT_SECRET = "segredo-de-teste-com-mais-de-32-caracteres!!";

const { perfilPatchFrom } = await import("../src/lib/perfil/input.ts");
const { avatarExibido } = await import("../src/lib/perfil/avatar.ts");

const raiz = fileURLToPath(new URL("..", import.meta.url));

function ler(rel) {
	return readFileSync(join(raiz, rel), "utf8");
}

const ASSET = "3f2504e0-4f89-41d3-9a0c-0305e82c3301";

// --- formato do campo ------------------------------------------------------

test("avatar aceita uuid e devolve o id limpo", () => {
	assert.deepEqual(perfilPatchFrom({ avatarAssetId: ASSET }), { avatarAssetId: ASSET });
	assert.deepEqual(perfilPatchFrom({ avatarAssetId: `  ${ASSET}  ` }), { avatarAssetId: ASSET });
});

test("avatar nulo ou vazio volta para a foto do Google", () => {
	// `null` e o que o formulario manda ao clicar em "voltar para a foto do Google".
	assert.deepEqual(perfilPatchFrom({ avatarAssetId: null }), { avatarAssetId: null });
	assert.deepEqual(perfilPatchFrom({ avatarAssetId: "" }), { avatarAssetId: null });
});

test("avatar ausente nao mexe no campo", () => {
	assert.deepEqual(perfilPatchFrom({ bio: "oi" }), { bio: "oi" });
});

test("avatar que nao e uuid responde 400", () => {
	for (const invalido of ["nao-e-uuid", "123", 42, {}, true, []]) {
		assert.throws(
			() => perfilPatchFrom({ avatarAssetId: invalido }),
			/avatar_invalido/,
			`deveria recusar ${JSON.stringify(invalido)}`
		);
	}
});

// --- precedencia na exibicao -----------------------------------------------

test("a foto escolhida vence a do Google", () => {
	const url = avatarExibido({ avatarAssetId: ASSET, avatarUrl: "https://google/foto.png" });

	assert.equal(url, `/api/imagens/${ASSET}`);
});

test("sem foto escolhida, usa a do Google", () => {
	assert.equal(
		avatarExibido({ avatarAssetId: null, avatarUrl: "https://google/foto.png" }),
		"https://google/foto.png"
	);
});

test("sem nenhuma das duas, sobra null para a inicial", () => {
	assert.equal(avatarExibido({ avatarAssetId: null, avatarUrl: null }), null);
});

// --- o login nao pode apagar a escolha -------------------------------------

test("o login com Google nao escreve avatarAssetId", () => {
	// `upsertGoogleUser` reescreve os campos do Google a cada entrada. Se
	// `avatarAssetId` entrasse em `profileFields`, a foto escolhida sumiria no
	// proximo login — o mesmo motivo que separou `displayName` de `name`.
	const fonte = ler("src/lib/auth/users.ts");
	const bloco = fonte.slice(fonte.indexOf("function profileFields"), fonte.indexOf("function isUniqueViolation"));

	assert.ok(!bloco.includes("avatarAssetId"), "profileFields nao pode tocar no avatar escolhido");
	assert.match(bloco, /avatarUrl: profile\.avatarUrl/);
});

// --- autorizacao de leitura ------------------------------------------------

test("a leitura publica da foto exige conta ativa", () => {
	const fonte = ler("src/app/api/imagens/[id]/route.ts");
	const bloco = fonte.slice(
		fonte.indexOf("async function eAvatarDeContaAtiva"),
		fonte.indexOf("async function podeLer")
	);

	assert.match(bloco, /avatarAssetId: assetId/);
	assert.match(bloco, /deactivatedAt: null/);
	assert.match(bloco, /deletedAt: null/);
	// Perfil privado continua com foto: a lista de conexoes mostra o avatar de
	// quem segue, mesmo sem expor id e @.
	assert.ok(!bloco.includes("profilePublic"), "perfil privado nao pode quebrar a foto");
});

test("o caminho do zine nao consulta o avatar", () => {
	const fonte = ler("src/app/api/imagens/[id]/route.ts");
	const bloco = fonte.slice(fonte.indexOf("async function podeLer"), fonte.indexOf("function cacheDaImagem"));

	// A checagem de avatar e a ultima: imagem de zine publico sai sem consultar
	// `users`. Sem isso, toda imagem servida pagaria uma consulta extra.
	const zine = bloco.indexOf('searchParams.get("zine")');
	const avatar = bloco.indexOf("return eAvatar()");

	assert.ok(zine > -1 && avatar > zine, "o avatar so entra depois do zine");
	assert.match(bloco, /return eAvatar\(\);\s*\n\}/, "e so no fim, quando nada mais autorizou");
});

test("gravar o avatar confere que o asset e de quem esta editando", () => {
	// Sem esta checagem, apontar para o asset de outra pessoa publicaria a
	// imagem alheia: a leitura publica autoriza justamente por este vinculo.
	const fonte = ler("src/lib/perfil/repo.ts");

	assert.match(fonte, /async function exigirAssetProprio/);
	assert.match(fonte, /asset\.ownerId !== userId/);
	assert.match(fonte, /await exigirAssetProprio\(db, userId, patch\.avatarAssetId\)/);
});

// --- tela de edicao --------------------------------------------------------

test("a edicao do perfil oferece um seletor de foto", () => {
	const fonte = ler("src/app/Perfil/editar/page.tsx");

	assert.match(fonte, /type="file"/);
	assert.match(fonte, /accept="image\/png,image\/jpeg"/);
	assert.match(fonte, /data-testid="campo-avatar"/);
});

test("a foto e recortada em quadrado antes de subir", () => {
	const fonte = ler("src/lib/imagens/avatar-image.ts");

	assert.match(fonte, /const lado = Math\.min\(bitmap\.width, bitmap\.height\)/);
	assert.match(fonte, /AVATAR_LADO = 512/);
});

test("da para voltar para a foto do Google", () => {
	const fonte = ler("src/app/Perfil/editar/page.tsx");

	assert.match(fonte, /Voltar para a foto do Google/);
	assert.match(fonte, /salvarPerfil\(\{ avatarAssetId: null \}\)/);
});

// --- com Postgres real ------------------------------------------------------

const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
	test("avatar do perfil com banco (pulada: DATABASE_URL ausente)", { skip: true }, () => {});
} else {
	const { randomUUID } = await import("node:crypto");
	const { mkdtempSync } = await import("node:fs");
	const { tmpdir } = await import("node:os");
	const { after, before, beforeEach } = await import("node:test");
	const { aceiteLegal } = await import("./helpers/aceite-legal.mjs");

	process.env.IMAGE_STORAGE_DIR = mkdtempSync(join(tmpdir(), "zine-avatar-"));
	delete process.env.S3_BUCKET;
	delete process.env.S3_ACCESS_KEY_ID;
	delete process.env.S3_SECRET_ACCESS_KEY;

	const eu = await import("../src/app/api/autores/eu/route.ts");
	const imagens = await import("../src/app/api/imagens/[id]/route.ts");
	const { SESSION_COOKIE, signSessionToken } = await import("../src/lib/session.ts");
	const { getImageStorage, imageStorageKey, resetImageStorage } = await import("../src/lib/imagens/index.ts");
	const { PrismaPg } = await import("@prisma/adapter-pg");
	const { PrismaClient } = await import("../src/generated/prisma/client.ts");

	const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: DATABASE_URL }) });
	const BASE = "http://localhost:3000";
	const DOMINIO = "@teste-avatar.local";
	const PNG = Uint8Array.from(
		Buffer.from(
			"iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl2nXQAAAAASUVORK5CYII=",
			"base64"
		)
	);

	let dona;
	let outra;
	let cookieDona;

	function pedidoPerfil(corpo, cookie = cookieDona) {
		return new Request(`${BASE}/api/autores/eu`, {
			method: "PATCH",
			headers: {
				host: "localhost:3000",
				"content-type": "application/json",
				...(cookie ? { cookie } : {}),
			},
			body: JSON.stringify(corpo),
		});
	}

	async function criarUsuario(email) {
		return db.user.create({ data: { email, name: email, googleId: `sub-${email}`, ...aceiteLegal() } });
	}

	async function criarAsset(ownerId) {
		const chave = imageStorageKey(randomUUID(), "image/png");
		const asset = await db.imageAsset.create({
			data: { ownerId, storageKey: chave, mime: "image/png", width: 1, height: 1, byteSize: PNG.byteLength },
		});

		await getImageStorage().put(chave, PNG, "image/png");

		return asset;
	}

	function lerImagem(id, cookie) {
		return imagens.GET(
			new Request(`${BASE}/api/imagens/${id}`, {
				headers: { host: "localhost:3000", ...(cookie ? { cookie } : {}) },
			}),
			{ params: Promise.resolve({ id }) }
		);
	}

	before(async () => {
		await db.user.deleteMany({ where: { email: { endsWith: DOMINIO } } });
		dona = await criarUsuario(`dona${DOMINIO}`);
		outra = await criarUsuario(`outra${DOMINIO}`);
		cookieDona = `${SESSION_COOKIE}=${await signSessionToken({ userId: dona.id, email: dona.email })}`;
	});

	beforeEach(async () => {
		resetImageStorage();
		await db.user.updateMany({
			where: { email: { endsWith: DOMINIO } },
			data: { avatarAssetId: null, avatarUrl: null, profilePublic: true, deactivatedAt: null },
		});
		await db.imageAsset.deleteMany({ where: { owner: { email: { endsWith: DOMINIO } } } });
	});

	after(async () => {
		await db.user.deleteMany({ where: { email: { endsWith: DOMINIO } } });
		await db.$disconnect();
	});

	test("gravar o proprio asset guarda a foto escolhida", async () => {
		const asset = await criarAsset(dona.id);
		const response = await eu.PATCH(pedidoPerfil({ avatarAssetId: asset.id }));
		const corpo = await response.json();

		assert.equal(response.status, 200);
		assert.equal(corpo.autor.avatarAssetId, asset.id);
		assert.equal(corpo.autor.avatarUrl, `/api/imagens/${asset.id}`);
	});

	test("apontar para o asset de outra pessoa responde 404", async () => {
		// O ponto critico: sem esta checagem, a foto de outra conta sairia como
		// avatar desta, e a leitura publica autoriza pelo vinculo.
		const alheio = await criarAsset(outra.id);
		const response = await eu.PATCH(pedidoPerfil({ avatarAssetId: alheio.id }));

		assert.equal(response.status, 404);
		assert.equal((await response.json()).error, "avatar_nao_encontrado");

		const depois = await db.user.findUnique({ where: { id: dona.id }, select: { avatarAssetId: true } });
		assert.equal(depois.avatarAssetId, null, "a recusa nao pode gravar nada");
	});

	test("null volta para a foto do Google", async () => {
		const asset = await criarAsset(dona.id);

		await db.user.update({
			where: { id: dona.id },
			data: { avatarAssetId: asset.id, avatarUrl: "https://google/foto.png" },
		});

		const response = await eu.PATCH(pedidoPerfil({ avatarAssetId: null }));
		const corpo = await response.json();

		assert.equal(corpo.autor.avatarAssetId, null);
		assert.equal(corpo.autor.avatarUrl, "https://google/foto.png");
	});

	test("a foto escolhida vence a do Google na leitura publica", async () => {
		const asset = await criarAsset(dona.id);

		await db.user.update({
			where: { id: dona.id },
			data: { avatarAssetId: asset.id, avatarUrl: "https://google/foto.png" },
		});

		const response = await eu.GET(
			new Request(`${BASE}/api/autores/eu`, { headers: { host: "localhost:3000", cookie: cookieDona } })
		);
		const corpo = await response.json();

		assert.equal(corpo.autor.avatarUrl, `/api/imagens/${asset.id}`);
	});

	test("a foto do perfil sai sem sessao", async () => {
		const asset = await criarAsset(dona.id);

		await db.user.update({ where: { id: dona.id }, data: { avatarAssetId: asset.id } });

		const response = await lerImagem(asset.id, null);

		assert.equal(response.status, 200);
	});

	test("asset sem vinculo nenhum continua fechado", async () => {
		const asset = await criarAsset(dona.id);
		const response = await lerImagem(asset.id, null);

		assert.equal(response.status, 404, "so o avatar e os zines publicos abrem a leitura");
	});

	test("trocar a foto fecha a leitura da anterior", async () => {
		const antiga = await criarAsset(dona.id);
		const nova = await criarAsset(dona.id);

		await db.user.update({ where: { id: dona.id }, data: { avatarAssetId: antiga.id } });
		assert.equal((await lerImagem(antiga.id, null)).status, 200);

		await db.user.update({ where: { id: dona.id }, data: { avatarAssetId: nova.id } });

		assert.equal((await lerImagem(antiga.id, null)).status, 404);
		assert.equal((await lerImagem(nova.id, null)).status, 200);
	});

	test("conta desativada para de servir a foto", async () => {
		const asset = await criarAsset(dona.id);

		await db.user.update({ where: { id: dona.id }, data: { avatarAssetId: asset.id, deactivatedAt: new Date() } });

		const response = await lerImagem(asset.id, null);

		assert.equal(response.status, 404);
	});

	test("perfil privado continua com a foto na lista de conexoes", async () => {
		// `listConnections` mostra nome e avatar de quem segue mesmo com perfil
		// fechado; exigir perfil publico aqui deixaria a foto quebrada.
		const asset = await criarAsset(outra.id);

		await db.user.update({
			where: { id: outra.id },
			data: { avatarAssetId: asset.id, profilePublic: false },
		});

		assert.equal((await lerImagem(asset.id, null)).status, 200);
	});

	test("a foto do perfil nao vai para o cache longo", async () => {
		// Com `immutable`, trocar ou remover a foto nao apareceria para quem ja
		// baixou: o navegador reusaria a imagem antiga por um ano.
		const asset = await criarAsset(dona.id);

		await db.user.update({ where: { id: dona.id }, data: { avatarAssetId: asset.id } });

		const response = await lerImagem(asset.id, null);

		assert.equal(response.status, 200);
		assert.ok(!response.headers.get("cache-control").includes("immutable"));
		assert.match(response.headers.get("cache-control"), /max-age=300/);
	});
}
