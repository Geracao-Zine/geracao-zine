import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

const {
	ImageError,
	getImageStorage,
	imageStorageKey,
	resetImageStorage,
	validateImageFile,
} = await import("../src/lib/imagens/index.ts");
const { urlDaImagem } = await import("../src/lib/imagens/client.ts");

const PNG = new Uint8Array([
	0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
	0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
	0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
	0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4,
	0x89, 0x00, 0x00, 0x00, 0x0a, 0x49, 0x44, 0x41,
	0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00,
	0x05, 0x00, 0x01, 0x0d, 0x0a, 0x2d, 0xb4, 0x00,
	0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae,
	0x42, 0x60, 0x82,
]);

async function comStorageLocal(corpo) {
	const raiz = await mkdtemp(join(tmpdir(), "zine-imagens-"));

	process.env.IMAGE_STORAGE_DIR = raiz;
	delete process.env.S3_BUCKET;
	delete process.env.S3_ACCESS_KEY_ID;
	delete process.env.S3_SECRET_ACCESS_KEY;
	process.env.NODE_ENV = "test";
	resetImageStorage();

	try {
		await corpo(getImageStorage(), raiz);
	} finally {
		resetImageStorage();
		await rm(raiz, { recursive: true, force: true });
	}
}

test("a chave do objeto usa a extensao do formato validado", () => {
	assert.equal(imageStorageKey("abc", "image/png"), "images/abc.png");
	assert.equal(imageStorageKey("abc", "image/jpeg"), "images/abc.jpg");
});

test("a URL da imagem escapa o id e leva o zine quando ha leitura publica", () => {
	assert.equal(urlDaImagem("abc"), "/api/imagens/abc");
	assert.equal(urlDaImagem("a/b", "zine-1"), "/api/imagens/a%2Fb?zine=zine-1");
});

test("o fallback local grava, le e apaga os mesmos bytes", async () => {
	await comStorageLocal(async (storage, raiz) => {
		const chave = imageStorageKey("abc", "image/png");

		await storage.put(chave, PNG, "image/png");

		assert.deepEqual(new Uint8Array(await readFile(join(raiz, chave))), PNG);
		assert.deepEqual(await storage.get(chave), PNG);

		await storage.delete(chave);
		assert.equal(await storage.get(chave), null);
	});
});

test("apagar o que nao existe nao quebra o fluxo", async () => {
	await comStorageLocal(async (storage) => {
		await storage.delete(imageStorageKey("sumiu", "image/png"));
	});
});

test("chave com caminho relativo nao escapa do diretorio de imagens", async () => {
	await comStorageLocal(async (storage) => {
		await assert.rejects(
			() => storage.get("../fora.png"),
			(error) => error instanceof ImageError && error.code === "chave_invalida"
		);
	});
});

test("sem bucket configurado a producao falha em vez de gravar em disco", () => {
	const anterior = process.env.NODE_ENV;
	process.env.NODE_ENV = "production";
	resetImageStorage();

	try {
		assert.throws(
			() => getImageStorage(),
			(error) => error instanceof ImageError && error.code === "armazenamento_indisponivel"
		);
	} finally {
		process.env.NODE_ENV = anterior;
		resetImageStorage();
	}
});

/** Configura um bucket completo, roda o caso e restaura o ambiente. */
function comBucket(extra, corpo) {
	const guardado = {};

	for (const chave of [
		"NODE_ENV",
		"S3_BUCKET",
		"S3_ENDPOINT",
		"S3_REGION",
		"S3_ACCESS_KEY_ID",
		"S3_SECRET_ACCESS_KEY",
		"S3_FORCE_PATH_STYLE",
	]) {
		guardado[chave] = process.env[chave];
	}

	process.env.NODE_ENV = "production";
	process.env.S3_BUCKET = "geracao-zine";
	process.env.S3_ACCESS_KEY_ID = "chave";
	process.env.S3_SECRET_ACCESS_KEY = "segredo";
	process.env.S3_FORCE_PATH_STYLE = "true";
	delete process.env.S3_ENDPOINT;
	delete process.env.S3_REGION;
	Object.assign(process.env, extra);
	resetImageStorage();

	try {
		corpo();
	} finally {
		for (const [chave, valor] of Object.entries(guardado)) {
			if (valor === undefined) {
				delete process.env[chave];
			} else {
				process.env[chave] = valor;
			}
		}

		resetImageStorage();
	}
}

function erroDeConfiguracao(padrao) {
	return (error) =>
		error instanceof ImageError &&
		error.code === "armazenamento_indisponivel" &&
		error.status === 503 &&
		padrao.test(error.message);
}

test("endpoint http fora de loopback e recusado com 503 em vez de virar 500", () => {
	// O B2 nao atende a porta 80: sem esta validacao o erro seria ECONNREFUSED
	// dentro do send, que a rota devolve como falha_interna sem explicacao.
	comBucket(
		{ S3_ENDPOINT: "http://s3.us-east-005.backblazeb2.com", S3_REGION: "us-east-005" },
		() => {
			assert.throws(() => getImageStorage(), erroDeConfiguracao(/https:\/\//));
		}
	);
});

test("endpoint que nao e URL e recusado com 503", () => {
	comBucket(
		{ S3_ENDPOINT: "s3.us-east-005.backblazeb2.com", S3_REGION: "us-east-005" },
		() => {
			assert.throws(() => getImageStorage(), erroDeConfiguracao(/URL válida/));
		}
	);
});

test("regiao divergente do endpoint do B2 e recusada com 503", () => {
	// `auto` e valor do R2; num endpoint do B2 assina errado e vira
	// SignatureDoesNotMatch, tambem fora dos erros previstos.
	comBucket(
		{ S3_ENDPOINT: "https://s3.us-east-005.backblazeb2.com", S3_REGION: "auto" },
		() => {
			assert.throws(() => getImageStorage(), erroDeConfiguracao(/us-east-005/));
		}
	);
});

test("endpoint https do B2 com a regiao certa e aceito", () => {
	comBucket(
		{ S3_ENDPOINT: "https://s3.us-east-005.backblazeb2.com", S3_REGION: "us-east-005" },
		() => {
			assert.doesNotThrow(() => getImageStorage());
		}
	);
});

test("endpoint http em loopback continua aceito para MinIO e testes", () => {
	comBucket({ S3_ENDPOINT: "http://127.0.0.1:9000", S3_REGION: "us-east-1" }, () => {
		assert.doesNotThrow(() => getImageStorage());
	});
});

test("sem endpoint o cliente S3 continua valendo para a AWS pura", () => {
	comBucket({ S3_REGION: "us-east-1" }, () => {
		assert.doesNotThrow(() => getImageStorage());
	});
});


test("a validacao olha os bytes, nao o tipo declarado pelo navegador", async () => {
	const arquivo = new File([PNG], "foto.gif", { type: "image/gif" });
	const validada = await validateImageFile(arquivo);

	assert.equal(validada.mime, "image/png");
	assert.equal(validada.width, 1);
	assert.equal(validada.height, 1);
	assert.deepEqual(validada.bytes, PNG);
});

test("arquivo que nao e PNG nem JPEG e recusado com formato_invalido", async () => {
	await assert.rejects(
		() => validateImageFile(new File([new Uint8Array([1, 2, 3])], "x.png", { type: "image/png" })),
		(error) => error instanceof ImageError && error.code === "formato_invalido"
	);
});
