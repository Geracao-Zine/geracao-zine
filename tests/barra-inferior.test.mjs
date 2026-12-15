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

test("a barra inferior tem os cinco destinos da imagem", () => {
        assert.match(barra, /aria-label="Navegacao principal"/);
        assert.match(barra, /grid h-full grid-cols-5/);

        for (const rotulo of ["Início", "Explorar", "Criar", "Salvos", "Menu"]) {
                assert.match(barra, new RegExp(`<span>${rotulo}</span>`), `falta ${rotulo}`);
        }

        assert.match(barra, /LuHouse/);
        assert.match(barra, /LuCompass/);
        assert.match(barra, /LuPlus/);
        assert.match(barra, /LuBookmark/);
        assert.match(barra, /LuUser/);
        assert.match(barra, /AvatarDoUsuario/);
        assert.ok(!barra.includes("GrMenu"), "o hamburguer saiu da barra");
});

test("o menu mobile troca Apoie por Salvos para quem esta logado", () => {
        assert.match(barra, /const autenticado = sessao\.status === "autenticado"/);
        assert.match(barra, /href="\/Library\?aba=favoritos"/);
        assert.match(barra, /<span>Salvos<\/span>/);
        assert.match(barra, /LuBookmark/);
        assert.match(barra, /href="\/Support"/);
        assert.match(barra, /<span>Apoie<\/span>/);
        assert.match(barra, /LuGift/);
});

test("Explorar usa bussola e aponta para a biblioteca", () => {
        assert.match(barra, /<LuCompass[^>]*\/>/);
        assert.match(barra, /href="\/Library"/);
        assert.match(barra, /<span>Explorar<\/span>/);
});

test("Criar fica destacado com um circulo de mais", () => {
        assert.match(barra, /bg-\[var\(--orange\)\] text-\[var\(--on-orange\)\]/);
        assert.match(barra, /<LuPlus/);
        assert.match(barra, /<span>Criar<\/span>/);
});

test("a barra usa a aba da URL para marcar Explorar e Salvos", () => {
        assert.match(barra, /useSearchParams/);
        assert.match(barra, /abaAtual: string \| null/);
        assert.match(barra, /const explorar = caminho === "\/Library" && abaAtual !== "favoritos"/);
        assert.match(barra, /const salvos = caminho === "\/Library" && abaAtual === "favoritos"/);
        assert.match(barra, /<Suspense fallback=\{<BarraInferiorConteudo abaAtual=\{null\} \/>\}>/);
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

test("a conta abre, fecha no Esc e e anunciada como dialogo", () => {
        assert.match(barra, /role="dialog"/);
        assert.match(barra, /aria-modal="true"/);
        assert.match(barra, /aria-expanded=\{aberto\}/);
        assert.match(barra, /aria-controls="menu-conta"/);
        assert.match(barra, /evento\.key === "Escape"/);
});

test("o menu mobile usa avatar e abre a folha de navegacao", () => {
        assert.match(barra, /<AvatarDoUsuario/);
        assert.match(barra, /user=\{sessao\.user\}/);
        assert.match(barra, /<span>Menu<\/span>/);
        assert.match(barra, /<NavLinks/);
        assert.match(barra, /variante="menu"/);
        assert.match(barra, /conta=\{autenticado\}/);
        assert.match(barra, /<MenuDoPerfil onNavegar=\{\(\) => setAberto\(false\)\} \/>/);
});

test("sem conta, o item de menu usa um avatar generico", () => {
        assert.match(barra, /sessao\.status === "autenticado" \? \(\s*<AvatarDoUsuario/);
        assert.match(barra, /<LuUser aria-hidden className="h-4 w-4"/);
});

test("a barra usa icones lineares do Lucide com microinteracoes", () => {
        assert.match(barra, /from "react-icons\/lu"/);
        assert.ok(!barra.includes("react-icons/hi2"), "a barra nao mistura Heroicons");
        assert.match(barra, /strokeWidth=\{1\.75\}/);
        assert.match(barra, /motion-safe:group-hover:scale-110/);
        assert.match(barra, /motion-safe:active:scale-95/);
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

test("o menu do desktop possui os tres destinos, na ordem Criar, Biblioteca e Apoie", () => {
        assert.ok(navLinks.includes('href: "/Library"'), "falta o destino /Library");
        assert.match(navLinks, /rotulo: "Biblioteca"/);

        for (const rotulo of ["Criar meu Zine", "Biblioteca", "Apoie"]) {
                assert.match(navLinks, new RegExp(`rotulo: "${rotulo}"`), `falta o destino ${rotulo}`);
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

test("a barra inferior distribui os cinco destinos em partes iguais", () => {
        assert.match(barra, /grid h-full grid-cols-5/);
        assert.ok(
                !barra.includes("grid-flow-col"),
                "a barra fixa nao precisa do fluxo antigo",
        );
});

test("/Library e a pagina oficial da biblioteca", () => {
        assert.match(paginaLibrary, /BibliotecaDaHome/, "reutiliza o mesmo componente da home");
        assert.ok(!paginaLibrary.includes("redirect("), "nao e mais um redirect");
        assert.match(paginaLibrary, /export const metadata/);
});
