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
const secoes = ler("src/components/BarraInferior/secoes.tsx");
const layout = ler("src/app/layout.tsx");
const globals = ler("src/app/globals.css");
const navLinks = ler("src/components/NavLinks/index.tsx");

test("a barra inferior junta home, secoes e menu", () => {
	assert.match(barra, /aria-label="Navegacao principal"/);
	assert.match(barra, /HiOutlineHome/, "home substitui o logo no celular");
	assert.match(barra, /GrMenu/, "o menu de hamburguer vive na barra de baixo");
	assert.match(barra, /useSecoesAtivas\(\)/, "as secoes da pagina entram no meio da barra");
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
	assert.match(layout, /ProvedorDeSecoes/);
	assert.match(layout, /<BarraInferior \/>/);
	assert.match(layout, /pt-\[var\(--navbar-height\)\]/);
	assert.match(
		layout,
		/pb-\[var\(--barra-inferior\)\]/,
		"sem reserva a barra fixa cobre o fim de toda pagina",
	);
});

test("o provedor envolve barra e paginas", () => {
	// Se o provedor morasse dentro da barra, as paginas seriam irmas dele e nao
	// alcancariam o contexto: as secoes nunca chegariam.
	const inicioProvedor = layout.indexOf("<ProvedorDeSecoes>");
	const fimProvedor = layout.indexOf("</ProvedorDeSecoes>");
	const posicaoBarra = layout.indexOf("<BarraInferior />");
	const posicaoChildren = layout.indexOf("{children}");

	assert.ok(inicioProvedor !== -1 && fimProvedor !== -1);
	assert.ok(posicaoBarra > inicioProvedor && posicaoBarra < fimProvedor);
	assert.ok(posicaoChildren > inicioProvedor && posicaoChildren < fimProvedor);
	assert.match(secoes, /SecoesContext\.Provider/);
	assert.match(secoes, /useSecoesDaBarra/);
});

test("o registro das secoes se limpa ao sair da pagina", () => {
	assert.match(
		secoes,
		/return \(\) => definir\(null\)/,
		"sem isso as abas da biblioteca ficariam na barra das outras paginas",
	);
});

test("os tokens de layout batem entre si", () => {
	assert.match(globals, /--altura-barra-inferior:\s*[\d.]+rem/);
	assert.match(
		globals,
		/--altura-conteudo:\s*calc\(100vh - var\(--navbar-height\) - var\(--barra-inferior\)\)/,
		"o min-h das paginas precisa descontar as duas barras",
	);
	// Sem navbar no celular, a altura dela e zero ate `md`.
	assert.match(globals, /--navbar-height:\s*0rem/);
	assert.match(globals, /@media \(min-width: 48rem\)/);
});

test("paginas sem secoes mostram o menu principal na barra", () => {
        assert.match(barra, /secoes \?\? <NavLinks variante="barra" \/>/);
        assert.match(navLinks, /aria-label="Menu principal"/);
        for (const rotulo of ["Criar", "Biblioteca", "Apoie"]) {
                assert.match(navLinks, new RegExp(`curto: "${rotulo}"`), `falta o destino ${rotulo}`);
        }
        assert.match(navLinks, /aria-current=\{selecionado \? "page" : undefined\}/);
});
