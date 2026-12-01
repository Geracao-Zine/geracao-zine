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
const pagina = ler("src/app/Library/page.tsx");

test("as tres secoes aparecem com icone e titulo", () => {
	for (const rotulo of ["Biblioteca", "Meus", "Favoritos"]) {
		assert.match(menu, new RegExp(`rotulo: "${rotulo}"`), `falta a aba ${rotulo}`);
	}

	// Icone em cima e titulo embaixo no celular: e o padrao de barra de
	// aplicativo, onde o alvo do toque fica estreito.
	assert.match(menu, /<Icone aria-hidden/);
	assert.match(menu, /<span[^>]*>\s*\{item\.rotulo\}/);
	assert.match(menu, /flex-col/, "no celular o icone precisa ficar acima do titulo");
});

test("o menu nao tem barra propria no celular", () => {
	// A barra do celular e uma so, a BarraInferior do layout. Se este bloco
	// voltasse a ser fixo, as duas barras se sobreporiam.
	assert.ok(
		!menu.includes("fixed inset-x-0 bottom-0"),
		"as secoes nao podem ser uma segunda barra fixa",
	);
	assert.match(
		menu,
		/md:mx-auto md:mb-8 md:w-fit/,
		"no desktop, sem barra inferior, as secoes viram uma pilula acima da lista",
	);
});

test("a pagina registra as secoes na barra inferior", () => {
	assert.match(pagina, /useSecoesDaBarra\(/);
	assert.match(
		pagina,
		/useMemo\(\s*\(\) => <LibraryNav aba=\{aba\} onSelect=\{setAba\} autenticado=\{autenticado\} \/>/,
		"sem identidade estavel o registro reescreveria o estado da barra a cada render",
	);
	// No desktop nao existe barra inferior: a pagina desenha as secoes sozinha.
	assert.match(pagina, /hidden md:block/);
});

test("as abas da conta somem para quem nao entrou", () => {
        // A regra vale nas duas telas porque mora no menu, nao em cada pagina.
        assert.match(menu, /const DA_CONTA: readonly Aba\[\] = \["meus", "favoritos"\]/);
        assert.match(menu, /export function ehDaConta\(aba: Aba\): boolean/);
        assert.match(menu, /const itens = autenticado === false \? ITENS\.filter/);
        // Tres itens no grid de tres colunas; um so precisa ocupar a largura toda.
        assert.match(menu, /itens\.length === 3 \? "grid-cols-3" : "grid-cols-1"/);
});

test("sem saber quem entrou o menu nao finge ser visitante", () => {
        // Era este o bug: `null` (carregando) caia no ramo de visitante, entao a
        // home abria com um item so e crescia quando a sessao chegava.
        assert.ok(
                !menu.includes("autenticado === true ? ITENS"),
                "carregando nao pode ser desenhado como visitante",
        );
        assert.match(menu, /const conhecido = autenticado !== null;/);
        assert.match(menu, /if \(!conhecido\) \{/);
        // O placeholder ocupa o lugar do item real: nada pula quando resolve.
        assert.match(menu, /animate-pulse/);
        assert.match(menu, /pointer-events-none/);
        assert.match(menu, /aria-busy=\{conhecido \? undefined : true\}/);
});

test("aba da conta pedida por visitante cai na biblioteca", () => {
        // Link salvo ou historico de quem saiu nao pode prender o visitante numa
        // aba que o menu nao oferece mais a ele.
        assert.match(pagina, /const semConta = sessao\.status === "anonimo" && ehDaConta\(pedida\)/);
        assert.match(pagina, /const aba: Aba = semConta \? "biblioteca" : pedida/);
});

test("o menu mantem os papeis de acessibilidade das abas", () => {
	// `role` e condicional: em modo link nao ha aba selecionada, e anunciar
	// tablist faria o leitor de tela esperar setas para trocar de aba.
	assert.ok(menu.includes('role={comoLinks ? undefined : "tablist"}'));
	assert.match(menu, /role="tab"/);
	assert.match(menu, /aria-selected=\{ativa\}/);
	assert.ok(
		menu.includes('aria-label={comoLinks ? "Atalhos da conta" : "Secoes da biblioteca"}')
	);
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

	// Texto de 11px pede 4.5:1. Os valores vem dos tokens que o componente usa.
	const claro = { fundo: "#F2EDE9", texto: "#63268C" };
	const escuro = { fundo: "#0D0D0D", texto: "#C084FC" };

	assert.ok(contraste(claro.texto, claro.fundo) >= 4.5, "tema claro abaixo de 4.5:1");
	assert.ok(contraste(escuro.texto, escuro.fundo) >= 4.5, "tema escuro abaixo de 4.5:1");

	assert.match(menu, /text-\[var\(--accent\)\]/);

	const css = ler("src/app/globals.css");
	assert.match(css, /--accent: #63268C;/);
	assert.match(css, /--accent: #C084FC;/);
});
