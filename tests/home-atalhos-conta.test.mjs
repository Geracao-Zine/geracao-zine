import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("..", import.meta.url));

function ler(rel) {
        return readFileSync(join(raiz, rel), "utf8");
}

const atalhos = ler("src/components/AtalhosDaConta/index.tsx");
const home = ler("src/app/page.tsx");
const menu = ler("src/components/LibraryNav/index.tsx");
const pagina = ler("src/app/Library/page.tsx");

test("a home mostra os atalhos da conta", () => {
        assert.match(home, /import AtalhosDaConta from "@\/components\/AtalhosDaConta"/);
        assert.match(home, /<AtalhosDaConta \/>/);
});

test("os atalhos aparecem para todos, com o conteudo filtrado pela sessao", () => {
        // "Meus" e "Favoritos" de um visitante seriam listas que ele nao tem.
        assert.match(atalhos, /sessao\.status === "anonimo"/);
        assert.ok(
                !atalhos.includes("return null"),
                "o menu da home nao desaparece mais: so perde as abas da conta",
        );
        // O filtro mora no menu, que e o mesmo das duas telas.
        assert.match(menu, /const itens = autenticado === false \? ITENS\.filter/);
});

test("carregando e servidor mudo viram null, nao visitante", () => {
        // Tres estados chegam da sessao (autenticado, anonimo, sem resposta) e o
        // menu so entende dois. Colapsar "nao sei" em `false` reproduzia o bug do
        // menu que nascia deslogado e depois se corrigia.
        assert.match(
                atalhos,
                /sessao\.status === "autenticado"\s*\n\s*\? true\s*\n\s*: sessao\.status === "anonimo"\s*\n\s*\? false\s*\n\s*: null/,
                "so anonimo pode virar false; o resto e null",
        );
});

test("os atalhos reaproveitam o menu da biblioteca", () => {
        // Duas listas de abas com icones proprios divergiriam na primeira mudanca.
        assert.match(atalhos, /import LibraryNav, \{ type Aba \} from "@\/components\/LibraryNav"/);
        assert.match(
                atalhos,
                /<LibraryNav aba=\{null\} onSelect=\{selecionar\} href=\{href\} autenticado=\{autenticado\} \/>/,
        );
        assert.ok(!atalhos.includes("react-icons"), "os icones vivem no LibraryNav, nao aqui");
});

test("escolher um atalho e um link para a biblioteca na aba certa", () => {
        assert.match(atalhos, /`\/Library\?aba=\$\{aba\}`/);
        // Navegacao por link: o atalho nao inventa um estado de aba na home.
        assert.match(menu, /import Link from "next\/link"/);
        assert.match(menu, /<Link key=\{item\.aba\} href=\{href\(item\.aba\)\}/);
});

test("em modo link o menu nao finge ser um tablist", () => {
        // Sem aba local nao ha tab selecionada; anunciar tablist confundiria
        // leitores de tela que esperam setas para trocar de aba.
        assert.match(menu, /role=\{comoLinks \? undefined : "tablist"\}/);
        assert.match(menu, /if \(comoLinks\) \{/);
});

test("no celular os atalhos entram na barra inferior", () => {
        assert.match(atalhos, /useSecoesDaBarra\(secoes\)/);
        assert.match(atalhos, /hidden md:block/, "no desktop as secoes sao desenhadas na home");
        // No desktop nao ha barra inferior: as secoes precisam ser desenhadas aqui.
        assert.match(atalhos, /hidden md:block/);
});

test("a biblioteca abre na aba pedida pela URL", () => {
        assert.match(pagina, /useSearchParams\(\)/);
        assert.match(pagina, /isAba\(abaDaUrl\) \? abaDaUrl : "biblioteca"/);
        // useSearchParams suspende; sem o limite o build pediria a pagina toda dinamica.
        assert.match(pagina, /<Suspense fallback=/);
});

test("a aba invalida na URL cai na biblioteca", () => {
        assert.match(menu, /export function isAba\(valor: string \| null\): valor is Aba/);
        assert.match(menu, /ABAS as readonly string\[\]\)\.includes\(valor\)/);
});
