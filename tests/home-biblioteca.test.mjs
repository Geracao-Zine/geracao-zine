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
const repo = ler("src/lib/zines/repo.ts");

test("a home e /Library montam o mesmo componente de biblioteca", () => {
        assert.match(home, /import BibliotecaDaHome from "@\/components\/BibliotecaDaHome"/);
        assert.match(home, /<BibliotecaDaHome \/>/);
        assert.match(biblioteca, /id="biblioteca"/);
});

test("a home oferece um atalho para a biblioteca no hero", () => {
        // O hero compacto cabe na primeira tela e leva direto a biblioteca, que
        // abre a leitura; o rotulo antigo continua fora para nao duplicar o CTA.
        assert.ok(!home.includes("Explorar Biblioteca"));
        assert.match(home, /href="#biblioteca"/);
        assert.match(home, /Explorar a biblioteca/);
});

test("a biblioteca aparece logo depois do hero", () => {
        const indiceHero = home.indexOf("Descubra novas vozes.");
        const indiceBiblioteca = home.indexOf("<BibliotecaDaHome />");
        const indicePassos = home.indexOf("Quer publicar?");

        assert.ok(indiceHero > 0);
        assert.ok(indiceBiblioteca > indiceHero, "a leitura vem depois do hero");
        assert.ok(indicePassos > indiceBiblioteca, "a criacao vem depois da leitura");
});

test("a home abre com leitura e o card laranja de criacao", () => {
        assert.match(home, /Descubra novas vozes\./);
        assert.match(home, /Sua próxima leitura está aqui\./);
        assert.match(home, /Publique antes que passe\./);
        assert.match(home, /Criar meu Zine/);
        assert.match(home, /bg-\[var\(--orange\)\]/);
        assert.match(home, /text-\[var\(--on-orange\)\]/);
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
        assert.match(biblioteca, /`\$\{caminho\}\?aba=\$\{proxima\}#biblioteca`/);
        assert.match(biblioteca, /`\$\{caminho\}#biblioteca`/);
        assert.match(
                biblioteca,
                /<Suspense/,
                "useSearchParams suspende; sem o limite a home inteira viraria dinamica",
        );
});

test("/Library e a pagina oficial da biblioteca, sem redirecionar", () => {
        const pagina = ler("src/app/Library/page.tsx");

        assert.match(pagina, /BibliotecaDaHome/, "usa o mesmo componente da home");
        assert.match(pagina, /export const metadata/, "tem titulo proprio");
        assert.ok(!pagina.includes("redirect("), "nao e mais um redirect");
        assert.ok(!pagina.includes("#biblioteca"), "nao depende mais da ancora da home");
});

test("a biblioteca nao altera mais o menu das outras telas", () => {
        assert.ok(!biblioteca.includes("useSecoesDaBarra"));
        assert.ok(!home.includes("useSecoesDaBarra"));
});

test("a biblioteca inclui os zines publicos do proprio leitor", () => {
        assert.ok(
                !repo.includes("ownerId: { not: viewerId }"),
                "o dono precisa ver os proprios zines publicos na biblioteca",
        );
});

test("privatizar na biblioteca tira o zine da lista publica", () => {
        assert.match(biblioteca, /aba === "biblioteca" && atualizado\.visibility === "private"/);
});
