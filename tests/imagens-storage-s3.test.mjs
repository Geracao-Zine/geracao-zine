import assert from "node:assert/strict";
import { createServer } from "node:http";
import { after, before, test } from "node:test";

const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

let servidor;
let endereco;
const objetos = new Map();
const pedidos = [];

function caminhoDaChave(url) {
        const caminho = new URL(url, endereco).pathname;

        return decodeURIComponent(caminho.replace(/^\/bucket\//, ""));
}

before(async () => {
        servidor = createServer((pedido, resposta) => {
                const partes = [];

                pedido.on("data", (parte) => partes.push(parte));
                pedido.on("end", () => {
                        const corpo = Buffer.concat(partes);
                        const chave = caminhoDaChave(pedido.url);

                        pedidos.push({
                                metodo: pedido.method,
                                chave,
                                headers: pedido.headers,
                                corpo,
                        });

                        if (pedido.method === "PUT") {
                                objetos.set(chave, corpo);
                                resposta.writeHead(200, { etag: '"teste"' });
                                resposta.end();
                                return;
                        }

                        if (pedido.method === "GET") {
                                const objeto = objetos.get(chave);

                                if (!objeto) {
                                        resposta.writeHead(404, { "content-type": "application/xml" });
                                        resposta.end(
                                                "<Error><Code>NoSuchKey</Code><Message>nao existe</Message></Error>"
                                        );
                                        return;
                                }

                                resposta.writeHead(200, {
                                        "content-type": "image/png",
                                        "content-length": String(objeto.length),
                                });
                                resposta.end(objeto);
                                return;
                        }

                        if (pedido.method === "DELETE") {
                                objetos.delete(chave);
                                resposta.writeHead(204);
                                resposta.end();
                                return;
                        }

                        resposta.writeHead(405);
                        resposta.end();
                });
        });

        await new Promise((resolve) => servidor.listen(0, "127.0.0.1", resolve));

        endereco = `http://127.0.0.1:${servidor.address().port}`;
        process.env.NODE_ENV = "test";
        process.env.S3_ENDPOINT = endereco;
        process.env.S3_BUCKET = "bucket";
        process.env.S3_ACCESS_KEY_ID = "chave";
        process.env.S3_SECRET_ACCESS_KEY = "segredo";
        process.env.S3_REGION = "auto";
        process.env.S3_FORCE_PATH_STYLE = "true";
});

after(async () => {
        const { resetImageStorage } = await import("../src/lib/imagens/index.ts");

        resetImageStorage();
        delete process.env.S3_ENDPOINT;
        delete process.env.S3_BUCKET;
        delete process.env.S3_ACCESS_KEY_ID;
        delete process.env.S3_SECRET_ACCESS_KEY;
        delete process.env.S3_REGION;
        delete process.env.S3_FORCE_PATH_STYLE;

        await new Promise((resolve) => servidor.close(resolve));
});

test("o storage S3 grava, le e apaga o mesmo objeto", async () => {
        const { getImageStorage, resetImageStorage } = await import("../src/lib/imagens/index.ts");

        resetImageStorage();

        const storage = getImageStorage();
        const chave = "images/teste-s3.png";

        await storage.put(chave, PNG, "image/png");

        assert.deepEqual(objetos.get(chave), Buffer.from(PNG));

        const pedidoPut = pedidos.find((item) => item.metodo === "PUT" && item.chave === chave);

        assert.ok(pedidoPut);
        assert.equal(pedidoPut.headers["content-type"], "image/png");
        assert.equal(
                pedidoPut.headers["cache-control"],
                "private, max-age=31536000, immutable"
        );

        assert.deepEqual(await storage.get(chave), PNG);

        await storage.delete(chave);

        assert.equal(objetos.has(chave), false);
        assert.equal(await storage.get(chave), null);
});

test("objeto ausente no S3 vira null em vez de erro", async () => {
        const { getImageStorage, resetImageStorage } = await import("../src/lib/imagens/index.ts");

        resetImageStorage();

        assert.equal(await getImageStorage().get("images/sumiu.png"), null);
});

test("apagar objeto ausente no S3 nao quebra", async () => {
        const { getImageStorage, resetImageStorage } = await import("../src/lib/imagens/index.ts");

        resetImageStorage();

        await getImageStorage().delete("images/nunca-existiu.png");
});
