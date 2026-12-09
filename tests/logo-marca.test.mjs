import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("..", import.meta.url));

function ler(rel) {
        return readFileSync(join(raiz, rel), "utf8");
}

function dimensoesPng(rel) {
        const bytes = readFileSync(join(raiz, rel));
        assert.equal(bytes.toString("ascii", 1, 4), "PNG");
        return { largura: bytes.readUInt32BE(16), altura: bytes.readUInt32BE(20) };
}

const navbar = ler("src/components/Navbar/index.tsx");
const barra = ler("src/components/BarraInferior/index.tsx");
const home = ler("src/app/page.tsx");

test("a navegacao usa a marca reduzida com as iniciais", () => {
        assert.match(navbar, /@\/assets\/logo-gz\.png/);
        assert.match(barra, /@\/assets\/logo-gz\.png/);
        assert.doesNotMatch(navbar, /GeraçãoZine\.png/);
        assert.doesNotMatch(barra, /GeraçãoZine\.png/);
});

test("a home usa a versao completa da marca", () => {
        assert.match(home, /@\/assets\/logo-geracao-zine\.png/);
        assert.doesNotMatch(home, /GeraçãoZine\.png/);
});

test("os arquivos da marca existem nas proporcoes certas", () => {
        assert.deepEqual(dimensoesPng("src/assets/logo-gz.png"), {
                largura: 1024,
                altura: 716,
        });
        assert.deepEqual(dimensoesPng("src/assets/logo-geracao-zine.png"), {
                largura: 1024,
                altura: 1536,
        });
});

test("o favicon usa a marca reduzida e tem varios tamanhos", () => {
        const bytes = readFileSync(join(raiz, "src/app/favicon.ico"));

        assert.equal(bytes.readUInt16LE(0), 0);
        assert.equal(bytes.readUInt16LE(2), 1);
        assert.ok(bytes.readUInt16LE(4) >= 3, "o ICO deve ter ao menos 3 tamanhos");
});
