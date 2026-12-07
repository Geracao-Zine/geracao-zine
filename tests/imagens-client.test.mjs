import assert from "node:assert/strict";
import { test } from "node:test";

const { enviarImagem, removerImagem } = await import("../src/lib/imagens/client.ts");

const PNG = Uint8Array.from(
        Buffer.from(
                "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl2nXQAAAAASUVORK5CYII=",
                "base64"
        )
);

const ALVO = { width: 2480, height: 3508 };

function arquivo(bytes = PNG) {
        return new File([bytes], "pixel.png", { type: "image/png" });
}

function resposta(corpo, status = 200) {
        return new Response(JSON.stringify(corpo), {
                status,
                headers: { "content-type": "application/json" },
        });
}

test("erro de sessao do upload vira mensagem para entrar na conta", async () => {
        const resultado = await enviarImagem(arquivo(), ALVO, async () =>
                resposta({ error: "nao_autenticado" }, 401)
        );

        assert.equal(resultado.ok, false);
        assert.equal(resultado.codigo, "nao_autenticado");
        assert.match(resultado.motivo, /Entre na sua conta/);
});

test("erro de tamanho do upload vira mensagem do limite", async () => {
        const resultado = await enviarImagem(arquivo(), ALVO, async () =>
                resposta({ error: "imagem_grande" }, 413)
        );

        assert.equal(resultado.ok, false);
        assert.equal(resultado.codigo, "imagem_grande");
        assert.match(resultado.motivo, /4 MB/);
});

test("erro de formato do upload vira mensagem de PNG ou JPEG", async () => {
        const resultado = await enviarImagem(arquivo(), ALVO, async () =>
                resposta({ error: "formato_invalido" }, 415)
        );

        assert.equal(resultado.ok, false);
        assert.equal(resultado.codigo, "formato_invalido");
        assert.match(resultado.motivo, /PNG ou JPEG/);
});

test("erro desconhecido do servidor cai na mensagem generica", async () => {
        const resultado = await enviarImagem(arquivo(), ALVO, async () =>
                resposta({ error: "falha_interna" }, 500)
        );

        assert.equal(resultado.ok, false);
        assert.equal(resultado.codigo, "falha_interna");
        assert.match(resultado.motivo, /Tente novamente/);
});

test("resposta de sucesso sem imagem valida e recusada", async () => {
        const resultado = await enviarImagem(arquivo(), ALVO, async () => resposta({}));

        assert.equal(resultado.ok, false);
        assert.match(resultado.motivo, /Tente novamente/);
});

test("falha de rede no upload nao derruba a tela", async () => {
        const resultado = await enviarImagem(arquivo(), ALVO, async () => {
                throw new Error("rede caiu");
        });

        assert.equal(resultado.ok, false);
        assert.match(resultado.motivo, /Tente novamente/);
});

test("bytes que nao sao PNG nem JPEG nem chegam a rede", async () => {
        let chamou = false;
        const resultado = await enviarImagem(
                new File([new Uint8Array([1, 2, 3])], "x.png", { type: "image/png" }),
                ALVO,
                async () => {
                        chamou = true;
                        throw new Error("nao deveria chamar");
                }
        );

        assert.equal(resultado.ok, false);
        assert.match(resultado.motivo, /PNG ou JPEG/);
        assert.equal(chamou, false);
});

test("dimensoes acima do limite sao recusadas antes da rede", async () => {
        const cabecalho = new Uint8Array(24);
        cabecalho.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
        const view = new DataView(cabecalho.buffer);

        view.setUint32(16, 9000);
        view.setUint32(20, 9000);

        let chamou = false;
        const resultado = await enviarImagem(arquivo(cabecalho), ALVO, async () => {
                chamou = true;
                throw new Error("nao deveria chamar");
        });

        assert.equal(resultado.ok, false);
        assert.match(resultado.motivo, /dimensões grandes demais/);
        assert.equal(chamou, false);
});

test("remover imagem apaga pelo id e devolve sucesso", async () => {
        let pedido = null;
        const resultado = await removerImagem("asset-1", async (url, init) => {
                pedido = { url, init };

                return new Response(null, { status: 204 });
        });

        assert.deepEqual(resultado, { ok: true });
        assert.equal(pedido.url, "/api/imagens/asset-1");
        assert.equal(pedido.init.method, "DELETE");
        assert.equal(pedido.init.credentials, "same-origin");
});

test("falha ao remover imagem devolve o codigo do servidor", async () => {
        const resultado = await removerImagem("asset-1", async () =>
                resposta({ error: "imagem_nao_encontrada" }, 404)
        );

        assert.equal(resultado.ok, false);
        assert.equal(resultado.codigo, "imagem_nao_encontrada");
        assert.match(resultado.motivo, /Tente novamente/);
});

test("erro de rede ao remover imagem nao derruba a tela", async () => {
        const resultado = await removerImagem("asset-1", async () => {
                throw new Error("rede caiu");
        });

        assert.equal(resultado.ok, false);
        assert.match(resultado.motivo, /Tente novamente/);
});
