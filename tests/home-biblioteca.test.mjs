import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("..", import.meta.url));

function ler(rel) {
        return readFileSync(join(raiz, rel), "utf8");
}

const home = ler("src/app/page.tsx");
const biblioteca = ler("src/components/BibliotecaDaHome/index.tsx");
const paginaAntiga = ler("src/app/Library/page.tsx");

test("a biblioteca passa a viver na home", () => {
        assert.match(home, /import BibliotecaDaHome from "@\/components\/BibliotecaDaHome"/);
        assert.match(home, /<BibliotecaDaHome \/>/);
        assert.match(biblioteca, /id="biblioteca"/);
        assert.match(home, /href="#biblioteca"/, "o CTA da home rola ate a secao");
});

test("a home carrega a biblioteca publica, os zines da conta e os favoritos", () => {
        assert.match(biblioteca, /listarBiblioteca/);
        assert.match(biblioteca, /listarFavoritos/);
        assert.match(biblioteca, /listarZinesDaConta/);
        assert.match(biblioteca, /filtrarZines/);
        assert.match(biblioteca, /LibraryNav/);
});

test("a aba mora na URL para link e historico continuarem funcionando", () => {
        assert.match(biblioteca, /useSearchParams\(\)/);
        assert.match(biblioteca, /isAba\(abaDaUrl\) \? abaDaUrl : "biblioteca"/);
        assert.match(biblioteca, /`\/\?aba=\$\{proxima\}#biblioteca`/);
        assert.match(
                biblioteca,
                /<Suspense/,
                "useSearchParams suspende; sem o limite a home inteira viraria dinamica",
        );
});

test("links antigos de /Library redirecionam para a secao da home", () => {
        assert.match(paginaAntiga, /redirect/);
        assert.match(paginaAntiga, /\/#biblioteca/);
        assert.match(paginaAntiga, /\/\?aba=\$\{encodeURIComponent\(aba\)\}#biblioteca/);
});

test("a biblioteca nao altera mais o menu das outras telas", () => {
        assert.ok(!biblioteca.includes("useSecoesDaBarra"));
        assert.ok(!home.includes("useSecoesDaBarra"));
});
