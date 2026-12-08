import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("..", import.meta.url));

function ler(rel) {
	return readFileSync(join(raiz, rel), "utf8");
}

const css = ler("src/app/globals.css");
const home = ler("src/app/page.tsx");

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

test("a paleta do board de marca esta declarada", () => {
	for (const [token, valor] of Object.entries({
		"--rosa": "#F04E98",
		"--laranja": "#F46A2E",
		"--creme": "#F8F3EE",
		"--tinta": "#1E1B1C",
		"--grafite": "#352F31",
	})) {
		assert.match(css, new RegExp(`${token}: ${valor};`), `falta ${token}`);
	}
});

test("o papel e o texto do tema claro saem da paleta", () => {
	assert.match(css, /--background: #F8F3EE;/);
	assert.match(css, /--foreground: #1E1B1C;/);
	assert.ok(contraste("#1E1B1C", "#F8F3EE") >= 4.5, "texto do tema claro abaixo de 4.5:1");
});

test("o tema escuro inverte papel e texto", () => {
	assert.match(css, /--background: #1E1B1C;/);
	assert.match(css, /--foreground: #F8F3EE;/);
	assert.ok(contraste("#F8F3EE", "#1E1B1C") >= 4.5, "texto do tema escuro abaixo de 4.5:1");
});

test("as cores de marca nao viram texto pequeno", () => {
	// Sao acentos de fundo: sobre o creme ficam abaixo do minimo para texto.
	assert.ok(contraste("#F04E98", "#F8F3EE") < 4.5, "o rosa puro nao serve para texto");
	assert.ok(contraste("#F46A2E", "#F8F3EE") < 4.5, "o laranja puro nao serve para texto");
});

test("os acentos de texto usam variantes que passam em 4.5:1", () => {
	// Tema claro: texto de acento sobre o papel creme.
	assert.ok(contraste("#9C1B57", "#F8F3EE") >= 4.5, "acento claro abaixo de 4.5:1");
	assert.ok(contraste("#A83D0C", "#F8F3EE") >= 4.5, "acento quente claro abaixo de 4.5:1");
	// Tema escuro: texto de acento sobre a tinta.
	assert.ok(contraste("#F79FC6", "#1E1B1C") >= 4.5, "acento escuro abaixo de 4.5:1");
	assert.ok(contraste("#F49A6E", "#1E1B1C") >= 4.5, "acento quente escuro abaixo de 4.5:1");
	// Texto de apoio nos dois temas.
	assert.ok(contraste("#5A5356", "#F8F3EE") >= 4.5, "texto de apoio claro abaixo de 4.5:1");
	assert.ok(contraste("#B3ADAA", "#1E1B1C") >= 4.5, "texto de apoio escuro abaixo de 4.5:1");
});

test("o botao primario leva texto branco sobre um fundo que sustenta o contraste", () => {
	// `--purple` pinta o fundo do botao primario, que tem texto branco.
	assert.ok(contraste("#FFFFFF", "#B41A64") >= 4.5, "botao primario abaixo de 4.5:1");
	assert.match(css, /--purple: #B41A64;/);
});

test("os tokens de preenchimento nao clareiam no tema escuro", () => {
	// `--purple` e `--purple-dark` aparecem em botoes e faixas com texto branco
	// por cima. Se acompanhassem o tema e virassem rosa claro, o branco cairia
	// para 1.96:1. Quem clareia no escuro e `--accent`, que e cor de texto.
	const escuro = css.slice(css.indexOf("prefers-color-scheme: dark"));
	assert.ok(!/--purple: #F/.test(escuro), "--purple nao pode virar cor clara no escuro");
	assert.ok(!/--purple-dark: #F/.test(escuro), "--purple-dark nao pode virar cor clara no escuro");
	assert.ok(contraste("#FFFFFF", "#B41A64") >= 4.5, "branco sobre --purple no escuro");
	assert.ok(contraste("#FFFFFF", "#9C1B57") >= 4.5, "branco sobre --purple-dark no escuro");
	// `--accent` e cor de texto: precisa clarear para continuar legivel na tinta.
	assert.ok(contraste("#F79FC6", "#1E1B1C") >= 4.5, "acento de texto no tema escuro");
});

const ESCALAS = {
        rosa: {
                50: "#FBF1F6", 100: "#F8DDE9", 200: "#F6C1D9", 300: "#F79FC6",
                400: "#F476B0", 500: "#F04E98", 600: "#E4257C", 700: "#C31D69",
                800: "#9C1B57", 900: "#65153A",
        },
        laranja: {
                50: "#FBF4F1", 100: "#F8E5DD", 200: "#F6D1C1", 300: "#F5B89E",
                400: "#F49A6E", 500: "#F46A2E", 600: "#E14E0E", 700: "#A83D0C",
                800: "#7C2F0E", 900: "#4E210E",
        },
};

const PASSOS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900];

test("as escalas de variacao do rosa e do laranja estao declaradas", () => {
        for (const [familia, degraus] of Object.entries(ESCALAS)) {
                for (const passo of PASSOS) {
                        const token = `--${familia}-${passo}`;
                        assert.match(
                                css,
                                new RegExp(`${token}: ${degraus[passo]};`),
                                `falta ${token}`,
                        );
                }
        }
});

test("a escala escurece de forma monotonica", () => {
        // Do 50 ao 900 a luminancia so cai. Se um degrau empatasse ou subisse, a
        // escala deixaria de ser util para ordenar hierarquia de cor.
        for (const [familia, degraus] of Object.entries(ESCALAS)) {
                let anterior = Infinity;
                for (const passo of PASSOS) {
                        const atual = luminancia(degraus[passo]);
                        assert.ok(
                                atual < anterior,
                                `${familia}-${passo} nao e mais escuro que o degrau anterior`,
                        );
                        anterior = atual;
                }
        }
});

test("a escala mantem o matiz da cor de marca", () => {
        // Variar claro/escuro nao pode desviar o matiz: senao o rosa vira
        // malva e o laranja vira marrom.
        function matiz(hex) {
                const [r, g, b] = [1, 3, 5]
                        .map((i) => parseInt(hex.slice(i, i + 2), 16))
                        .map((v) => v / 255);
                const max = Math.max(r, g, b);
                const min = Math.min(r, g, b);
                const d = max - min;
                if (d === 0) return 0;
                let h;
                if (max === r) h = ((g - b) / d) % 6;
                else if (max === g) h = (b - r) / d + 2;
                else h = (r - g) / d + 4;
                return ((h * 60) % 360 + 360) % 360;
        }

        for (const [familia, base] of [["rosa", 332.6], ["laranja", 18.2]]) {
                for (const passo of PASSOS) {
                        const h = matiz(ESCALAS[familia][passo]);
                        const distancia = Math.min(
                                Math.abs(h - base),
                                360 - Math.abs(h - base),
                        );
                        assert.ok(
                                distancia <= 3,
                                `${familia}-${passo} desviou ${distancia.toFixed(1)} graus do matiz`,
                        );
                }
        }
});

test("o degrau 600 nao serve para texto em tema nenhum", () => {
        // E a zona morta: claro demais para o tema claro, escuro demais para o
        // tema escuro. Documentado no CSS para ninguem usar como cor de texto.
        for (const familia of ["rosa", "laranja"]) {
                const cor = ESCALAS[familia][600];
                assert.ok(
                        contraste(cor, "#F8F3EE") < 4.5,
                        `${familia}-600 passou no creme e nao deveria`,
                );
                assert.ok(
                        contraste(cor, "#1E1B1C") < 4.5,
                        `${familia}-600 passou na tinta e nao deveria`,
                );
        }
});

test("os degraus escuros da escala servem para texto no tema claro", () => {
        for (const familia of ["rosa", "laranja"]) {
                for (const passo of [700, 800, 900]) {
                        assert.ok(
                                contraste(ESCALAS[familia][passo], "#F8F3EE") >= 4.5,
                                `${familia}-${passo} abaixo de 4.5:1 no creme`,
                        );
                }
        }
});

test("os degraus claros da escala servem para texto no tema escuro", () => {
        for (const familia of ["rosa", "laranja"]) {
                for (const passo of [50, 100, 200, 300, 400]) {
                        assert.ok(
                                contraste(ESCALAS[familia][passo], "#1E1B1C") >= 4.5,
                                `${familia}-${passo} abaixo de 4.5:1 na tinta`,
                        );
                }
        }
});

test("a escala nao duplica os acentos ja existentes", () => {
        // rosa-300 e rosa-800 sao `--accent` nos temas escuro e claro;
        // laranja-400 e laranja-700 sao `--accent-warm` nos mesmos temas.
        assert.equal(ESCALAS.rosa[300], "#F79FC6", "rosa-300 deve ser o --accent escuro");
        assert.equal(ESCALAS.rosa[800], "#9C1B57", "rosa-800 deve ser o --accent claro");
        assert.equal(ESCALAS.laranja[400], "#F49A6E", "laranja-400 deve ser o --accent-warm escuro");
        assert.equal(ESCALAS.laranja[700], "#A83D0C", "laranja-700 deve ser o --accent-warm claro");
});

test("o slogan da marca aparece na home", () => {
	assert.match(home, /Publique antes que passe/);
	// Assinatura de apoio: fora do `h1` e com a cor de acento, nao a de marca.
	const trecho = home.slice(home.indexOf("Publique antes que passe") - 400, home.indexOf("Publique antes que passe"));
	assert.match(trecho, /text-\[var\(--accent\)\]/);
	assert.ok(!trecho.includes("<h1"), "o slogan nao pode virar o titulo da pagina");
});
