import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, beforeEach, test } from "node:test";
import { aceiteLegal } from "./helpers/aceite-legal.mjs";

process.env.JWT_SECRET = "segredo-de-teste-com-mais-de-32-caracteres!!";
process.env.NODE_ENV = "test";
process.env.IMAGE_STORAGE_DIR = mkdtempSync(join(tmpdir(), "zine-imagens-routes-"));
delete process.env.S3_BUCKET;
delete process.env.S3_ACCESS_KEY_ID;
delete process.env.S3_SECRET_ACCESS_KEY;

const imagens = await import("../src/app/api/imagens/route.ts");
const detalhe = await import("../src/app/api/imagens/[id]/route.ts");
const { SESSION_COOKIE, signSessionToken } = await import("../src/lib/session.ts");
const { IMAGE_MAX_BYTES, getImageStorage, imageStorageKey, resetImageStorage } = await import(
        "../src/lib/imagens/index.ts"
);
const { createDraft, poemPages, serializeDraft } = await import("../src/domain/index.ts");

const BASE = "http://localhost:3000";
const DATABASE_URL = process.env.DATABASE_URL;
const semBanco = !DATABASE_URL;

const PNG = Uint8Array.from(
        Buffer.from(
                "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl2nXQAAAAASUVORK5CYII=",
                "base64"
        )
);

function pedido(caminho, init = {}) {
        return new Request(`${BASE}${caminho}`, {
                ...init,
                headers: {
                        host: "localhost:3000",
                        ...(init.headers ?? {}),
                },
        });
}

function pedidoComCorpo(caminho, corpo, cookie, headers = {}) {
        return pedido(caminho, {
                method: "POST",
                body: corpo,
                headers: {
                        ...(cookie ? { cookie } : {}),
                        ...headers,
                },
        });
}

function arquivoPng(bytes = PNG, nome = "pixel.png") {
        return new File([bytes], nome, { type: "image/png" });
}

function formulario(arquivo) {
        const form = new FormData();

        if (arquivo !== undefined) {
                form.append("arquivo", arquivo);
        }

        return form;
}

function conteudoComImagem(assetId) {
        const draft = createDraft();
        const pagina = poemPages(draft.doc)[0];

        draft.images = {
                [pagina.id]: {
                        assetId,
                        naturalWidth: 1,
                        naturalHeight: 1,
                        scale: 1,
                        offsetX: 0,
                        offsetY: 0,
                        alt: "",
                },
        };

        return JSON.parse(serializeDraft(draft));
}

// --- rotas que nao dependem do banco ----------------------------------------

test("upload sem sessao responde 401", async () => {
        const response = await imagens.POST(pedidoComCorpo("/api/imagens", formulario(arquivoPng()), null));

        assert.equal(response.status, 401);
        assert.equal((await response.json()).error, "nao_autenticado");
});

test("upload de origem estrangeira responde 403", async () => {
        const response = await imagens.POST(
                pedidoComCorpo("/api/imagens", formulario(arquivoPng()), null, {
                        origin: "https://site-malicioso.com",
                })
        );

        assert.equal(response.status, 403);
        assert.equal((await response.json()).error, "origem_invalida");
});

test("leitura com id fora do formato responde 404", async () => {
        const response = await detalhe.GET(pedido("/api/imagens/nao-e-uuid"), {
                params: Promise.resolve({ id: "nao-e-uuid" }),
        });

        assert.equal(response.status, 404);
        assert.equal((await response.json()).error, "imagem_nao_encontrada");
});

test("remocao sem sessao responde 401", async () => {
        const response = await detalhe.DELETE(pedido("/api/imagens/x", { method: "DELETE" }), {
                params: Promise.resolve({ id: "x" }),
        });

        assert.equal(response.status, 401);
});

test("remocao de origem estrangeira responde 403", async () => {
        const response = await detalhe.DELETE(
                pedido("/api/imagens/x", {
                        method: "DELETE",
                        headers: { origin: "https://site-malicioso.com" },
                }),
                { params: Promise.resolve({ id: "x" }) }
        );

        assert.equal(response.status, 403);
});

// --- rotas com Postgres real ------------------------------------------------

if (semBanco) {
        test("API de imagens com banco (pulada: DATABASE_URL ausente)", { skip: true }, () => {});
} else {
        const { PrismaPg } = await import("@prisma/adapter-pg");
        const { PrismaClient } = await import("../src/generated/prisma/client.ts");

        const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: DATABASE_URL }) });

        const DONO = "dono@teste-imagens.local";
        const OUTRO = "outro@teste-imagens.local";

        let dono;
        let outro;
        let cookieDono;
        let cookieOutro;

        const limpar = () => db.user.deleteMany({ where: { email: { endsWith: "@teste-imagens.local" } } });

        async function criarUsuario(email) {
                return db.user.create({ data: { email, name: email, googleId: `sub-${email}`, ...aceiteLegal() } });
        }

        async function criarZine(ownerId, visibility, assetId) {
                return db.zine.create({
                        data: {
                                ownerId,
                                title: `Zine ${visibility}`,
                                visibility,
                                content: conteudoComImagem(assetId),
                                contentVersion: 1,
                        },
                });
        }

        async function criarAsset(ownerId, { bytes = PNG, storageKey } = {}) {
                const chave = storageKey ?? imageStorageKey(randomUUID(), "image/png");
                const asset = await db.imageAsset.create({
                        data: {
                                ownerId,
                                storageKey: chave,
                                mime: "image/png",
                                width: 1,
                                height: 1,
                                byteSize: bytes ? bytes.byteLength : 0,
                        },
                });

                if (bytes) {
                        await getImageStorage().put(chave, bytes, "image/png");
                }

                return { asset, chave };
        }

        function pedidoUpload(corpo, cookie = cookieDono, headers = {}) {
                return pedidoComCorpo("/api/imagens", corpo, cookie, headers);
        }

        function pedidoDetalhe(id, init = {}) {
                return pedido(`/api/imagens/${id}`, init);
        }

        before(async () => {
                await limpar();
                dono = await criarUsuario(DONO);
                outro = await criarUsuario(OUTRO);
                cookieDono = `${SESSION_COOKIE}=${await signSessionToken({ userId: dono.id, email: DONO })}`;
                cookieOutro = `${SESSION_COOKIE}=${await signSessionToken({ userId: outro.id, email: OUTRO })}`;
        });

        beforeEach(async () => {
                resetImageStorage();
                await db.zine.deleteMany({ where: { owner: { email: { endsWith: "@teste-imagens.local" } } } });
                await db.imageAsset.deleteMany({ where: { owner: { email: { endsWith: "@teste-imagens.local" } } } });
        });

        after(async () => {
                await db.zine.deleteMany({ where: { owner: { email: { endsWith: "@teste-imagens.local" } } } });
                await db.imageAsset.deleteMany({ where: { owner: { email: { endsWith: "@teste-imagens.local" } } } });
                await limpar();
                await db.$disconnect();
                rmSync(process.env.IMAGE_STORAGE_DIR, { recursive: true, force: true });
        });

        test("upload recusa corpo que nao e multipart", async () => {
                const response = await imagens.POST(
                        pedidoUpload("nao e multipart", cookieDono, { "content-type": "text/plain" })
                );

                assert.equal(response.status, 400);
                assert.equal((await response.json()).error, "corpo_invalido");
        });

        test("upload sem arquivo responde 400", async () => {
                const response = await imagens.POST(pedidoUpload(formulario(), cookieDono));

                assert.equal(response.status, 400);
                assert.equal((await response.json()).error, "arquivo_ausente");
        });

        test("upload de arquivo vazio responde 400", async () => {
                const response = await imagens.POST(
                        pedidoUpload(formulario(new File([], "vazio.png", { type: "image/png" })), cookieDono)
                );

                assert.equal(response.status, 400);
                assert.equal((await response.json()).error, "imagem_vazia");
        });

        test("upload recusa formato que nao e PNG nem JPEG", async () => {
                const response = await imagens.POST(
                        pedidoUpload(
                                formulario(new File([new Uint8Array([1, 2, 3])], "x.png", { type: "image/png" })),
                                cookieDono
                        )
                );

                assert.equal(response.status, 415);
                assert.equal((await response.json()).error, "formato_invalido");
        });

        test("upload recusa arquivo acima do limite antes de ler os bytes", async () => {
                const response = await imagens.POST(
                        pedidoUpload(formulario(arquivoPng()), cookieDono, {
                                "content-length": String(IMAGE_MAX_BYTES + 512 * 1024),
                        })
                );

                assert.equal(response.status, 413);
                assert.equal((await response.json()).error, "imagem_grande");
        });

        test("upload recusa dimensoes acima do limite", async () => {
                const cabecalho = new Uint8Array(24);
                cabecalho.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
                const view = new DataView(cabecalho.buffer);

                view.setUint32(16, 9000);
                view.setUint32(20, 9000);

                const response = await imagens.POST(
                        pedidoUpload(formulario(arquivoPng(cabecalho, "grande.png")), cookieDono)
                );

                assert.equal(response.status, 413);
                assert.equal((await response.json()).error, "imagem_grande");
        });

        test("upload valido grava o asset do dono e os bytes no storage", async () => {
                const response = await imagens.POST(pedidoUpload(formulario(arquivoPng()), cookieDono));
                const corpo = await response.json();

                assert.equal(response.status, 201);
                assert.equal(corpo.imagem.mime, "image/png");
                assert.equal(corpo.imagem.width, 1);
                assert.equal(corpo.imagem.height, 1);
                assert.equal(corpo.imagem.byteSize, PNG.byteLength);

                const asset = await db.imageAsset.findUnique({ where: { id: corpo.imagem.id } });

                assert.equal(asset.ownerId, dono.id);
                assert.equal(asset.mime, "image/png");
                assert.deepEqual(await getImageStorage().get(asset.storageKey), PNG);
        });

        test("dono le a propria imagem com cache privado", async () => {
                const { asset } = await criarAsset(dono.id);
                const response = await detalhe.GET(pedidoDetalhe(asset.id, { headers: { cookie: cookieDono } }), {
                        params: Promise.resolve({ id: asset.id }),
                });

                assert.equal(response.status, 200);
                assert.equal(response.headers.get("content-type"), "image/png");
                assert.equal(response.headers.get("content-length"), String(PNG.byteLength));
                assert.equal(response.headers.get("cache-control"), "private, max-age=3600");
                assert.equal(response.headers.get("x-content-type-options"), "nosniff");
                assert.deepEqual(new Uint8Array(await response.arrayBuffer()), PNG);
        });

        test("outra conta nao le imagem sem vinculo publico", async () => {
                const { asset } = await criarAsset(dono.id);
                const response = await detalhe.GET(pedidoDetalhe(asset.id, { headers: { cookie: cookieOutro } }), {
                        params: Promise.resolve({ id: asset.id }),
                });

                assert.equal(response.status, 404);
        });

        test("zine publico libera a imagem referenciada sem sessao", async () => {
                const { asset } = await criarAsset(dono.id);
                const zine = await criarZine(dono.id, "public", asset.id);

                const response = await detalhe.GET(
                        pedidoDetalhe(`/api/imagens/${asset.id}?zine=${zine.id}`),
                        { params: Promise.resolve({ id: asset.id }) }
                );

                assert.equal(response.status, 200);
                assert.equal(response.headers.get("cache-control"), "public, max-age=31536000, immutable");
        });

        test("zine publico que nao referencia o asset nao libera a imagem", async () => {
                const { asset } = await criarAsset(dono.id);
                const outroAsset = randomUUID();
                const zine = await criarZine(dono.id, "public", outroAsset);

                const response = await detalhe.GET(
                        pedidoDetalhe(`/api/imagens/${asset.id}?zine=${zine.id}`),
                        { params: Promise.resolve({ id: asset.id }) }
                );

                assert.equal(response.status, 404);
        });

        test("zine privado nao libera a imagem sem sessao", async () => {
                const { asset } = await criarAsset(dono.id);
                const zine = await criarZine(dono.id, "private", asset.id);

                const response = await detalhe.GET(
                        pedidoDetalhe(`/api/imagens/${asset.id}?zine=${zine.id}`),
                        { params: Promise.resolve({ id: asset.id }) }
                );

                assert.equal(response.status, 404);
        });

        test("zine de outro dono nao libera a imagem", async () => {
                const { asset } = await criarAsset(dono.id);
                const zine = await criarZine(outro.id, "public", asset.id);

                const response = await detalhe.GET(
                        pedidoDetalhe(`/api/imagens/${asset.id}?zine=${zine.id}`),
                        { params: Promise.resolve({ id: asset.id }) }
                );

                assert.equal(response.status, 404);
        });

        test("imagem sem bytes no storage responde 404", async () => {
                const { asset } = await criarAsset(dono.id, { bytes: null });

                const response = await detalhe.GET(pedidoDetalhe(asset.id, { headers: { cookie: cookieDono } }), {
                        params: Promise.resolve({ id: asset.id }),
                });

                assert.equal(response.status, 404);
        });

        test("dono apaga a propria imagem do banco e do storage", async () => {
                const { asset, chave } = await criarAsset(dono.id);

                const response = await detalhe.DELETE(
                        pedidoDetalhe(asset.id, { method: "DELETE", headers: { cookie: cookieDono } }),
                        { params: Promise.resolve({ id: asset.id }) }
                );

                assert.equal(response.status, 204);
                assert.equal(await db.imageAsset.findUnique({ where: { id: asset.id } }), null);
                assert.equal(await getImageStorage().get(chave), null);
        });

        test("outra conta nao apaga imagem alheia", async () => {
                const { asset, chave } = await criarAsset(dono.id);

                const response = await detalhe.DELETE(
                        pedidoDetalhe(asset.id, { method: "DELETE", headers: { cookie: cookieOutro } }),
                        { params: Promise.resolve({ id: asset.id }) }
                );

                assert.equal(response.status, 404);
                assert.ok(await db.imageAsset.findUnique({ where: { id: asset.id } }));
                assert.deepEqual(await getImageStorage().get(chave), PNG);
        });

        test("apagar id inexistente responde 404", async () => {
                const response = await detalhe.DELETE(
                        pedidoDetalhe(randomUUID(), { method: "DELETE", headers: { cookie: cookieDono } }),
                        { params: Promise.resolve({ id: randomUUID() }) }
                );

                assert.equal(response.status, 404);
        });
}
