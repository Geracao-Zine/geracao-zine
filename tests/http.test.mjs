import assert from "node:assert/strict";
import { test } from "node:test";

const { isSameOrigin, json } = await import("../src/lib/http.ts");

function pedido(headers = {}) {
        return new Request("http://localhost:3000/api/teste", { headers });
}

test("sem Origin aceita, porque cliente que nao e navegador nao manda o cabecalho", () => {
        assert.equal(isSameOrigin(pedido()), true);
});

test("Origin igual ao Host e aceita", () => {
        assert.equal(
                isSameOrigin(pedido({ host: "localhost:3000", origin: "http://localhost:3000" })),
                true
        );
});

test("Origin de outro host ou outra porta e recusada", () => {
        assert.equal(
                isSameOrigin(pedido({ host: "localhost:3000", origin: "https://site-malicioso.com" })),
                false
        );
        assert.equal(
                isSameOrigin(pedido({ host: "localhost:3000", origin: "http://localhost:3001" })),
                false
        );
});

test("Origin sem Host e recusada", () => {
        assert.equal(isSameOrigin(pedido({ origin: "http://localhost:3000" })), false);
});

test("Origin malformada e recusada em vez de derrubar a rota", () => {
        assert.equal(isSameOrigin(pedido({ host: "localhost:3000", origin: "nao-e-url" })), false);
});

test("json define status, tipo e cabecalhos extras", async () => {
        const resposta = json({ ok: true }, 201, { "x-teste": "sim" });

        assert.equal(resposta.status, 201);
        assert.equal(resposta.headers.get("content-type"), "application/json");
        assert.equal(resposta.headers.get("x-teste"), "sim");
        assert.deepEqual(await resposta.json(), { ok: true });
});
