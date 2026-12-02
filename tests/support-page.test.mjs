import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { APOIO } from "../src/lib/apoio.ts";

const raiz = fileURLToPath(new URL("..", import.meta.url));

function ler(rel) {
        return readFileSync(join(raiz, rel), "utf8");
}

test("a configuracao de apoio tem apenas o Apoia.se", () => {
        assert.equal(APOIO.apoiaSe.url, "https://apoia.se/geracaozine");
        assert.equal(APOIO.apoiaSe.emCriacao, true);
        assert.ok(!("pix" in APOIO), "o canal Pix nao deve voltar sem decisao explicita");
});

test("a pagina nao expoe mais chave Pix nem botao de copiar", () => {
        const pagina = ler("src/app/Support/page.tsx");
        const configuracao = ler("src/lib/apoio.ts");

        assert.doesNotMatch(pagina, /Pix|pix/);
        assert.doesNotMatch(pagina, /BotaoCopiarPix/);
        assert.doesNotMatch(configuracao, /42411273800|424\.112\.738-00/);
});

test("a pagina faz a propaganda do Apoia.se", () => {
        const pagina = ler("src/app/Support/page.tsx");

        assert.match(pagina, /APOIO\.apoiaSe\.url/);
        assert.match(pagina, /Apoiar no Apoia\.se/);
        assert.match(pagina, /Apoio mensal, sem fidelidade/);
        assert.match(pagina, /Cloudflare R2/);
        assert.match(pagina, /não cobra egress/);
});

test("a pagina mostra metas e recompensas da campanha", () => {
        const pagina = ler("src/app/Support/page.tsx");

        assert.match(pagina, /Metas da campanha/);
        assert.match(pagina, /R\$ 180/);
        assert.match(pagina, /R\$ 600/);
        assert.match(pagina, /Recompensas/);
        assert.match(pagina, /R\$ 5/);
        assert.match(pagina, /R\$ 15/);
        assert.match(pagina, /R\$ 30/);
        assert.match(pagina, /R\$ 50/);
});

test("a transparencia mostra o custo do Apoia.se", () => {
        const pagina = ler("src/app/Support/page.tsx");

        assert.match(pagina, /Custos e transparência/);
        assert.match(pagina, /desconta\s+13%\s+do\s+valor/);
        assert.doesNotMatch(pagina, /Banco do Brasil/);
});

test("o link do Apoia.se abre fora do site com rel seguro", () => {
        const pagina = ler("src/app/Support/page.tsx");

        assert.match(pagina, /target="_blank"/);
        assert.match(pagina, /rel="noreferrer"/);
});
