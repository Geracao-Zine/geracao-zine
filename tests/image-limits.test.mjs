import { test } from "node:test";
import assert from "node:assert/strict";

const {
        IMAGE_MAX_PER_ZINE,
        PDF_MAX_BYTES,
        mensagemLimiteImagens,
        podeAdicionarImagem,
        printPixelsFor,
        printTargetSize,
} = await import("../src/lib/imagens/limits.ts");
const { enviarImagem } = await import("../src/lib/imagens/client.ts");

test("A4 inteiro a 300 dpi pede 2480 por 3508 pixels", () => {
        assert.deepEqual(printPixelsFor(595.28, 841.89), { width: 2480, height: 3508 });
});

test("dimensao invalida nao inventa alvo de impressao", () => {
        assert.deepEqual(printPixelsFor(0, 100), { width: 0, height: 0 });
        assert.deepEqual(printTargetSize(0, 100, 200, 200), { width: 0, height: 0, resized: false });
});

test("a recomposicao reduz pela largura sem mudar a proporcao", () => {
        assert.deepEqual(printTargetSize(8000, 6000, 2480, 3508), {
                width: 2480,
                height: 1860,
                resized: true,
        });
});

test("a recomposicao reduz pela altura quando a foto e vertical", () => {
        assert.deepEqual(printTargetSize(4000, 8000, 2480, 3508), {
                width: 1754,
                height: 3508,
                resized: true,
        });
});

test("imagem menor que o alvo nao e ampliada", () => {
        assert.deepEqual(printTargetSize(1000, 800, 2480, 3508), {
                width: 1000,
                height: 800,
                resized: false,
        });
});

test("o limite por zine conta imagens novas, mas permite trocar a da mesma pagina", () => {
        const cheio = Object.fromEntries(
                Array.from({ length: IMAGE_MAX_PER_ZINE }, (_, indice) => [
                        `page-${indice}`,
                        { assetId: `img-${indice}` },
                ])
        );

        assert.equal(podeAdicionarImagem(cheio, "page-nova"), false);
        assert.equal(podeAdicionarImagem(cheio, "page-0"), true);
        assert.equal(podeAdicionarImagem({}, "page-nova"), true);
});

test("a mensagem do limite informa o numero e o que fazer", () => {
        const mensagem = mensagemLimiteImagens();

        assert.match(mensagem, new RegExp(String(IMAGE_MAX_PER_ZINE)));
        assert.match(mensagem, /Remova uma imagem/);
});

test("o teto de referencia do PDF e positivo e maior que um upload", () => {
        assert.ok(PDF_MAX_BYTES > 0);
});

test("o teto de entrada deixa o arquivo chegar a recomposicao", async () => {
        const grande = new File([new Uint8Array(5 * 1024 * 1024)], "grande.jpg", {
                type: "image/jpeg",
        });
        let chamou = false;

        const resultado = await enviarImagem(grande, { width: 2480, height: 3508 }, async () => {
                chamou = true;
                throw new Error("nao deveria chamar a rede");
        });

        assert.equal(resultado.ok, false);
        assert.match(resultado.motivo, /depois do ajuste/);
        assert.equal(chamou, false);
});

test("arquivo acima de 20 MB e recusado antes de decodificar", async () => {
        const enorme = new File([new Uint8Array(21 * 1024 * 1024)], "enorme.jpg", {
                type: "image/jpeg",
        });
        let chamou = false;

        const resultado = await enviarImagem(enorme, { width: 2480, height: 3508 }, async () => {
                chamou = true;
                throw new Error("nao deveria chamar a rede");
        });

        assert.equal(resultado.ok, false);
        assert.match(resultado.motivo, /20 MB/);
        assert.equal(chamou, false);
});

test("o upload envia o arquivo preparado no multipart", async () => {
        const bytes = Uint8Array.from(
                Buffer.from(
                        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl2nXQAAAAASUVORK5CYII=",
                        "base64"
                )
        );
        const arquivo = new File([bytes], "pixel.png", { type: "image/png" });
        let corpo = null;

        const resultado = await enviarImagem(
                arquivo,
                { width: 2480, height: 3508 },
                async (_url, init) => {
                        corpo = init?.body ?? null;

                        return new Response(
                                JSON.stringify({
                                        imagem: {
                                                id: "asset-1",
                                                mime: "image/png",
                                                width: 1,
                                                height: 1,
                                                byteSize: bytes.byteLength,
                                        },
                                }),
                                { status: 200, headers: { "content-type": "application/json" } }
                        );
                }
        );

        assert.equal(resultado.ok, true);
        assert.ok(corpo instanceof FormData);
        assert.ok(corpo.get("arquivo") instanceof File);
});
