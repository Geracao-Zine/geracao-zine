import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("..", import.meta.url));

function ler(rel) {
        return readFileSync(join(raiz, rel), "utf8");
}

const menu = ler("src/components/LibraryNav/index.tsx");
const biblioteca = ler("src/components/BibliotecaDaHome/index.tsx");

test("as tres secoes aparecem com icone e titulo", () => {
        for (const rotulo of ["Biblioteca", "Meus", "Favoritos"]) {
                assert.match(menu, new RegExp(`rotulo: "${rotulo}"`), `falta a aba ${rotulo}`);
        }

        assert.match(menu, /<Icone aria-hidden/);
        assert.match(menu, /<span[^>]*>\s*\{item\.rotulo\}/);
        assert.match(menu, /flex-col/, "no celular o icone precisa ficar acima do titulo");
});

test("o menu nao tem barra propria", () => {
        assert.ok(
                !menu.includes("fixed inset-x-0 bottom-0"),
                "a unica barra fixa e a BarraInferior do layout",
        );
        assert.match(
                menu,
                /md:mx-auto md:mb-8 md:w-fit/,
                "no desktop as abas viram uma pilula acima da lista",
        );
});

test("a home desenha as secoes dentro da biblioteca", () => {
        assert.match(biblioteca, /<LibraryNav aba=\{aba\} onSelect=\{setAba\} autenticado=\{autenticado\} \/>/);
        assert.ok(!biblioteca.includes("useSecoesDaBarra"), "a barra inferior nao muda por pagina");
        assert.ok(!menu.includes("href"), "as abas trocam a lista, nao navegam para outra rota");
});

test("trocar de aba preserva a rota atual", () => {
        assert.match(
                biblioteca,
                /proxima === "biblioteca"\s*\? `\$\{caminho\}#biblioteca`\s*: `\$\{caminho\}\?aba=\$\{proxima\}#biblioteca`/,
        );
        assert.ok(!biblioteca.includes('"/?aba='), "a aba nao pode voltar para a home");
});

test("as abas da conta somem para quem nao entrou", () => {
        assert.match(menu, /const DA_CONTA: readonly Aba\[\] = \["meus", "favoritos"\]/);
        assert.match(menu, /export function ehDaConta\(aba: Aba\): boolean/);
        assert.match(menu, /const itens = autenticado === false \? ITENS\.filter/);
        assert.match(menu, /itens\.length === 3 \? "grid-cols-3" : "grid-cols-1"/);
});

test("sem saber quem entrou o menu nao finge ser visitante", () => {
        assert.ok(
                !menu.includes("autenticado === true ? ITENS"),
                "carregando nao pode ser desenhado como visitante",
        );
        assert.match(menu, /const conhecido = autenticado !== null;/);
        assert.match(menu, /if \(!conhecido\) \{/);
        assert.match(menu, /animate-pulse/);
        assert.match(menu, /pointer-events-none/);
        assert.match(menu, /aria-busy=\{conhecido \? undefined : true\}/);
});

test("aba da conta pedida por visitante cai na biblioteca", () => {
        assert.match(biblioteca, /const semConta = sessao\.status === "anonimo" && ehDaConta\(pedida\)/);
        assert.match(biblioteca, /const aba: Aba = semConta \? "biblioteca" : pedida/);
});

test("o menu mantem os papeis de acessibilidade das abas", () => {
        assert.match(menu, /role="tablist"/);
        assert.match(menu, /role="tab"/);
        assert.match(menu, /aria-selected=\{ativa\}/);
        assert.match(menu, /aria-label="Secoes da biblioteca"/);
});

test("o menu nao depende de biblioteca de icones nova", () => {
        assert.match(menu, /from "react-icons\/hi2"/);
});

test("os rotulos das abas tem contraste suficiente nos dois temas", () => {
        function linear(c) {
                const v = c / 255;
                return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
        }

        function luminancia(hex) {
                const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
                return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
        }

        function contraste(a, b) {
                const [claro, escuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
                return (claro + 0.05) / (escuro + 0.05);
        }

        const claro = { fundo: "#F8F3EE", texto: "#A83D0C" };
        const escuro = { fundo: "#191817", texto: "#F49A6E" };

        assert.ok(contraste(claro.texto, claro.fundo) >= 4.5, "tema claro abaixo de 4.5:1");
        assert.ok(contraste(escuro.texto, escuro.fundo) >= 4.5, "tema escuro abaixo de 4.5:1");

        assert.match(menu, /text-\[var\(--accent\)\]/);

        const css = ler("src/app/globals.css");
        assert.match(css, /--accent: #A83D0C;/);
        assert.match(css, /--accent: #F49A6E;/);
});
