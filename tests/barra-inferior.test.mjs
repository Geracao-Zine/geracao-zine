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
const layout = ler("src/app/layout.tsx");
const globals = ler("src/app/globals.css");
const navLinks = ler("src/components/NavLinks/index.tsx");
const paginaLibrary = ler("src/app/Library/page.tsx");

test("a barra inferior tem home, menu principal e hamburguer", () => {
        assert.match(barra, /aria-label="Navegacao principal"/);
        assert.match(barra, /HiOutlineHome/, "home substitui o logo no celular");
        assert.match(barra, /GrMenu/, "o menu de hamburguer vive na barra de baixo");
        assert.match(barra, /<NavLinks variante="barra" autenticado=\{autenticado\} \/>/);
});

test("o menu mobile troca Apoie por Favoritos para quem esta logado", () => {
        assert.match(barra, /const autenticado = sessao\.status === "autenticado"/);
        assert.match(barra, /<NavLinks variante="barra" autenticado=\{autenticado\} \/>/);
        assert.match(
                barra,
                /<NavLinks\n\s*autenticado=\{autenticado\}\n\s*variante="menu"\n\s*onClick=\{\(\) => setAberto\(false\)\}\n\s*\/>/,
        );
        assert.match(navLinks, /autenticado\?: boolean/);
        assert.match(navLinks, /const destinos = autenticado \? DESTINOS_COM_CONTA : DESTINOS/);
        assert.match(navLinks, /href: "\/Library\?aba=favoritos"/);
        assert.match(navLinks, /curto: "Favoritos"/);
});

test("Apoie usa um icone proprio, separado do coracao de Favoritos", () => {
        assert.match(navLinks, /href: "\/Support"[^\n]*icone: HiOutlineGift/);
        assert.match(
                navLinks,
                /href: "\/Library\?aba=favoritos",\n\s*rotulo: "Favoritos",\n\s*curto: "Favoritos",\n\s*icone: HiOutlineHeart/,
        );
});

test("o menu da barra e o mesmo em todas as telas", () => {
        assert.ok(!barra.includes("useSecoesAtivas"), "nenhuma pagina troca o miolo da barra");
        assert.ok(!barra.includes("secoes"), "a barra nao depende de secoes da pagina");
        assert.ok(!layout.includes("ProvedorDeSecoes"), "o contexto de secoes foi removido");
});

test("a home fica marcada quando ja estamos nela", () => {
        assert.match(barra, /aria-current=\{inicio \? "page" : undefined\}/);
        assert.match(barra, /const inicio = caminho === "\/"/);
});

test("a barra so existe no celular", () => {
        assert.match(barra, /md:hidden/);
        assert.match(barra, /fixed inset-x-0 bottom-0/);
        assert.match(
                barra,
                /env\(safe-area-inset-bottom\)/,
                "sem isso a barra encosta na area de gestos do iPhone",
        );
});

test("o menu abre, fecha no Esc e e anunciado como dialogo", () => {
        assert.match(barra, /role="dialog"/);
        assert.match(barra, /aria-modal="true"/);
        assert.match(barra, /aria-expanded=\{aberto\}/);
        assert.match(barra, /aria-controls="menu-celular"/);
        assert.match(barra, /evento\.key === "Escape"/);
});

test("o layout reserva o espaco das duas barras", () => {
        assert.match(layout, /<Navbar \/>/);
        assert.match(layout, /<BarraInferior \/>/);
        assert.match(layout, /pt-\[var\(--navbar-height\)\]/);
        assert.match(
                layout,
                /pb-\[var\(--barra-inferior\)\]/,
                "sem reserva a barra fixa cobre o fim de toda pagina",
        );
});

test("os tokens de layout batem entre si", () => {
        assert.match(globals, /--altura-barra-inferior:\s*[\d.]+rem/);
        assert.match(
                globals,
                /--altura-conteudo:\s*calc\(100vh - var\(--navbar-height\) - var\(--barra-inferior\)\)/,
                "o min-h das paginas precisa descontar as duas barras",
        );
        assert.match(globals, /--navbar-height:\s*0rem/);
        assert.match(globals, /@media \(min-width: 48rem\)/);
});

test("o menu possui os tres destinos, na ordem Criar, Biblioteca e Apoie", () => {
        assert.ok(navLinks.includes('href: "/Library"'), "falta o destino /Library");
        assert.match(navLinks, /rotulo: "Biblioteca"/);

        for (const curto of ["Criar", "Biblioteca", "Apoie"]) {
                assert.match(navLinks, new RegExp(`curto: "${curto}"`), `falta o destino ${curto}`);
        }

        const ordem = ['href: "/Create"', 'href: "/Library"', 'href: "/Support"'].map((trecho) =>
                navLinks.indexOf(trecho),
        );

        assert.ok(ordem.every((posicao) => posicao >= 0), "algum destino nao foi encontrado");
        assert.deepEqual(
                ordem,
                [...ordem].sort((a, b) => a - b),
                "a ordem deve ser Criar, Biblioteca, Apoie",
        );
        assert.match(navLinks, /aria-current=\{selecionado \? "page" : undefined\}/);
});

test("a barra inferior acomoda qualquer quantidade de destinos", () => {
        assert.match(navLinks, /grid-flow-col auto-cols-fr/);
        assert.ok(
                !navLinks.includes("grid-cols-2"),
                "grid-cols-2 quebra a barra quando ha 3 destinos",
        );
});

test("/Library e a pagina oficial da biblioteca", () => {
        assert.match(paginaLibrary, /BibliotecaDaHome/, "reutiliza o mesmo componente da home");
        assert.ok(!paginaLibrary.includes("redirect("), "nao e mais um redirect");
        assert.match(paginaLibrary, /export const metadata/);
});