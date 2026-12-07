import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { beforeEach, test } from "node:test";

const { getImage, imageBytesFor, loadImageBytesFor, putImage, resetImageStore } = await import(
        "../src/lib/image-store.ts"
);

const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function comFetch(fake, corpo) {
        const original = globalThis.fetch;

        globalThis.fetch = fake;

        return Promise.resolve(corpo()).finally(() => {
                globalThis.fetch = original;
        });
}

beforeEach(() => {
        resetImageStore();
});

test("sem imagens devolve mapa vazio e nao chama a rede", async () => {
        let chamou = false;

        const bytes = await comFetch(
                async () => {
                        chamou = true;
                        throw new Error("nao deveria chamar");
                },
                () => loadImageBytesFor({})
        );

        assert.equal(bytes.size, 0);
        assert.equal(chamou, false);
});

test("bytes no cache local nao vao para a rede", async () => {
        const assetId = putImage(PNG, "image/png");
        let chamou = false;

        const bytes = await comFetch(
                async () => {
                        chamou = true;
                        throw new Error("nao deveria chamar");
                },
                () => loadImageBytesFor({ pagina: { assetId } })
        );

        assert.equal(chamou, false);
        assert.deepEqual(bytes.get(assetId), PNG);
});

test("id que nao e UUID nao vira requisicao", async () => {
        let chamou = false;

        const bytes = await comFetch(
                async () => {
                        chamou = true;
                        throw new Error("nao deveria chamar");
                },
                () => loadImageBytesFor({ pagina: { assetId: "img-1" } })
        );

        assert.equal(chamou, false);
        assert.equal(bytes.size, 0);
});

test("busca o asset pelo endpoint e guarda no cache da sessao", async () => {
        const assetId = randomUUID();
        const chamadas = [];

        const bytes = await comFetch(
                async (url, init) => {
                        chamadas.push({ url, init });

                        return new Response(PNG, {
                                status: 200,
                                headers: { "content-type": "image/png" },
                        });
                },
                () => loadImageBytesFor({ pagina: { assetId } })
        );

        assert.deepEqual(bytes.get(assetId), PNG);
        assert.equal(chamadas.length, 1);
        assert.equal(chamadas[0].url, `/api/imagens/${assetId}`);
        assert.equal(chamadas[0].init.credentials, "same-origin");
        assert.deepEqual(getImage(assetId).bytes, PNG);

        let chamouDeNovo = false;

        const segunda = await comFetch(
                async () => {
                        chamouDeNovo = true;
                        throw new Error("nao deveria chamar");
                },
                () => loadImageBytesFor({ pagina: { assetId } })
        );

        assert.equal(chamouDeNovo, false);
        assert.deepEqual(segunda.get(assetId), PNG);
});

test("leitura publica leva o zine na URL", async () => {
        const assetId = randomUUID();
        const zineId = randomUUID();
        let url = null;

        await comFetch(
                async (endereco) => {
                        url = endereco;

                        return new Response(PNG, {
                                status: 200,
                                headers: { "content-type": "image/png" },
                        });
                },
                () => loadImageBytesFor({ pagina: { assetId } }, zineId)
        );

        assert.equal(url, `/api/imagens/${assetId}?zine=${zineId}`);
});

test("resposta 404 deixa a imagem de fora", async () => {
        const assetId = randomUUID();

        const bytes = await comFetch(
                async () => new Response("nao encontrada", { status: 404 }),
                () => loadImageBytesFor({ pagina: { assetId } })
        );

        assert.equal(bytes.size, 0);
        assert.equal(getImage(assetId), null);
});

test("resposta que nao e PNG nem JPEG deixa a imagem de fora", async () => {
        const assetId = randomUUID();

        const bytes = await comFetch(
                async () =>
                        new Response("<html></html>", {
                                status: 200,
                                headers: { "content-type": "text/html" },
                        }),
                () => loadImageBytesFor({ pagina: { assetId } })
        );

        assert.equal(bytes.size, 0);
        assert.equal(getImage(assetId), null);
});

test("erro de rede nao impede o restante do PDF", async () => {
        const primeiro = randomUUID();
        const segundo = randomUUID();

        const bytes = await comFetch(
                async (url) => {
                        if (url.includes(primeiro)) {
                                throw new Error("rede caiu");
                        }

                        return new Response(PNG, {
                                status: 200,
                                headers: { "content-type": "image/jpeg; charset=binary" },
                        });
                },
                () => loadImageBytesFor({ a: { assetId: primeiro }, b: { assetId: segundo } })
        );

        assert.equal(bytes.has(primeiro), false);
        assert.deepEqual(bytes.get(segundo), PNG);
        assert.equal(getImage(segundo).mime, "image/jpeg");
});

test("imageBytesFor ignora chave que a sessao ja perdeu", () => {
        const assetId = putImage(PNG, "image/png");
        const bytes = imageBytesFor({ a: { assetId }, b: { assetId: "img-sumiu" } });

        assert.equal(bytes.size, 1);
        assert.deepEqual(bytes.get(assetId), PNG);
});
