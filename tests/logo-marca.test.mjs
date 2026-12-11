import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("..", import.meta.url));

function ler(rel) {
        return readFileSync(join(raiz, rel), "utf8");
}

function infoPng(rel) {
        const bytes = readFileSync(join(raiz, rel));
        assert.equal(bytes.toString("ascii", 1, 4), "PNG");
        return {
                largura: bytes.readUInt32BE(16),
                altura: bytes.readUInt32BE(20),
                tipoCor: bytes[25],
        };
}

const navbar = ler("src/components/Navbar/index.tsx");
const barra = ler("src/components/BarraInferior/index.tsx");
const home = ler("src/app/page.tsx");

test("a navegacao usa a marca reduzida com as iniciais", () => {
        assert.match(navbar, /@\/assets\/logo_transparente\.png/);
        assert.match(barra, /@\/assets\/logo_transparente\.png/);
        assert.doesNotMatch(navbar, /GeraçãoZine\.png/);
        assert.doesNotMatch(barra, /GeraçãoZine\.png/);
});

test("a home usa a marca reduzida no hero editorial", () => {
        assert.match(home, /@\/assets\/logo_transparente\.png/);
        assert.doesNotMatch(home, /logo-geracao-zine-laranja\.svg/);
        assert.doesNotMatch(home, /GeraçãoZine\.png/);

        const svg = ler("src/assets/logo-geracao-zine-laranja.svg");

        assert.match(svg, /fill="#E84301"/);
});

test("a marca reduzida e horizontal e tem uma versao transparente", () => {
        const marca = infoPng("src/assets/logo-gz.png");
        const transparente = infoPng("src/assets/logo_transparente.png");

        assert.ok(marca.largura > marca.altura, "a marca reduzida deve ser horizontal");
        assert.ok(marca.largura >= 1000, "a marca precisa de largura para telas densas");
        assert.deepEqual(
                { largura: transparente.largura, altura: transparente.altura },
                { largura: marca.largura, altura: marca.altura },
                "a versao transparente deve ter o mesmo recorte da marca",
        );
        assert.equal(transparente.tipoCor, 6, "a versao transparente precisa de canal alfa");
});

test("a versao completa e vertical e tem resolucao suficiente", () => {
        const completa = infoPng("src/assets/logo-geracao-zine.png");

        assert.ok(completa.altura > completa.largura, "a versao completa deve ser vertical");
        assert.ok(completa.altura >= 800, "a versao completa precisa de altura para a home");
});

test("o favicon usa a marca reduzida e tem varios tamanhos", () => {
        const bytes = readFileSync(join(raiz, "src/app/favicon.ico"));

        assert.equal(bytes.readUInt16LE(0), 0);
        assert.equal(bytes.readUInt16LE(2), 1);
        assert.ok(bytes.readUInt16LE(4) >= 3, "o ICO deve ter ao menos 3 tamanhos");
});
