import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("..", import.meta.url));

function ler(rel) {
        return readFileSync(join(raiz, rel), "utf8");
}

const barra = ler("src/components/BarraInferior/index.tsx");
const navLinks = ler("src/components/NavLinks/index.tsx");

test("o hamburguer usa secoes com separadores finos", () => {
        for (const titulo of ["Navegação", "Conta"]) {
                assert.match(barra, new RegExp(titulo));
        }
        const separadores = barra.match(/<hr className="border-t border-zinc-200 dark:border-zinc-800" \/>/g) ?? [];
        assert.ok(separadores.length >= 2, "cada secao precisa de uma linha discreta antes");
});

test("o hamburguer mobile mostra o perfil com foto", () => {
        assert.match(barra, /<NavLinks variante="menu" onClick=\{\(\) => setAberto\(false\)\} \/>/);
        assert.match(barra, /<MenuDoPerfil variante="mobile" onNavegar=\{\(\) => setAberto\(false\)\} \/>/);
        assert.match(navLinks, /variante\?: "topo" \| "barra" \| "menu"/);
});

test("configuracoes e a ultima secao do hamburguer", () => {
        const conta = barra.indexOf('<MenuDoPerfil variante="mobile"');
        const configuracoes = barra.indexOf('href="/Configuracoes"');
        assert.ok(conta > -1, "a secao de conta precisa existir");
        assert.ok(configuracoes > conta, "configuracoes precisa vir depois da conta");
        assert.match(barra, /aria-label="Configurações"/);
        assert.match(barra, /Configurações/);
});
