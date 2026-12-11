import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
	filtrarZines,
	normalizarBusca,
	OPCOES_DE_DOBRA,
	TODAS_AS_CATEGORIAS,
	TODAS_AS_DOBRAS,
} from "../src/lib/zines/filtro-biblioteca.ts";

const raiz = fileURLToPath(new URL("..", import.meta.url));

function ler(rel) {
	return readFileSync(join(raiz, rel), "utf8");
}

function zine({ id, title, name, username = null, format = "trifold", coverTitle = title, coverAuthor = name }) {
	return {
		id,
		title,
		visibility: "public",
		content: { format, cover: { title: coverTitle, author: coverAuthor } },
		contentVersion: 1,
		slug: null,
		updatedAt: "2026-12-01T00:00:00.000Z",
		author: { id: "autor-1", name, avatarUrl: null, username },
		mine: false,
		favorited: false,
	};
}

const zines = [
	zine({ id: "1", title: "Poesia de Rua", name: "Ana", format: "trifold" }),
	zine({ id: "2", title: "Fanzine do João", name: "João", username: "joao", format: "mini-zine" }),
	zine({ id: "3", title: "Geração Solta", name: "Steve", format: "banner-a4" }),
];

test("a busca ignora acento, caixa e espaços nas pontas", () => {
	assert.equal(normalizarBusca("  GERAÇÃO  "), "geracao");
	assert.deepEqual(filtrarZines(zines, "poesia", TODAS_AS_DOBRAS).map((item) => item.id), ["1"]);
	assert.deepEqual(filtrarZines(zines, "JOAO", TODAS_AS_DOBRAS).map((item) => item.id), ["2"]);
	assert.deepEqual(filtrarZines(zines, "geracao", TODAS_AS_DOBRAS).map((item) => item.id), ["3"]);
});

test("a busca encontra o autor pelo nome ou pelo handle", () => {
	assert.deepEqual(filtrarZines(zines, "ana", TODAS_AS_DOBRAS).map((item) => item.id), ["1"]);
	assert.deepEqual(filtrarZines(zines, "@joao", TODAS_AS_DOBRAS).map((item) => item.id), ["2"]);
});

test("o filtro por dobra usa o formato do rascunho salvo", () => {
	assert.deepEqual(filtrarZines(zines, "", "trifold").map((item) => item.id), ["1"]);
	assert.deepEqual(filtrarZines(zines, "", "mini-zine").map((item) => item.id), ["2"]);
	assert.deepEqual(filtrarZines(zines, "", "banner-a4").map((item) => item.id), ["3"]);
});

test("busca e dobra se combinam sem esconder o resultado certo", () => {
	assert.deepEqual(filtrarZines(zines, "poesia", "trifold").map((item) => item.id), ["1"]);
	assert.deepEqual(filtrarZines(zines, "joao", "trifold"), []);
});

test("zine sem rascunho legivel nao entra quando ha filtro de dobra", () => {
	const semRascunho = { ...zines[0], id: "4", title: "Antigo", content: null };

	assert.deepEqual(filtrarZines([semRascunho], "", TODAS_AS_DOBRAS).map((item) => item.id), ["4"]);
	assert.deepEqual(filtrarZines([semRascunho], "", "trifold"), []);
});

test("as opcoes de dobra saem do catalogo unico de formatos", () => {
	assert.ok(OPCOES_DE_DOBRA.length >= 10);
	assert.deepEqual(
		OPCOES_DE_DOBRA.find((opcao) => opcao.id === "trifold"),
		{ id: "trifold", label: "Tríptico (carta)" }
	);
});

test("a pagina aplica os filtros apenas na aba da biblioteca", () => {
	const pagina = ler("src/components/BibliotecaDaHome/index.tsx");

	assert.match(pagina, /import FiltrosDaBiblioteca from "@\/components\/FiltrosDaBiblioteca"/);
	assert.match(pagina, /filtrarZines\(zines, termo, dobra\)/);
	assert.match(pagina, /aba === "biblioteca" \? filtrarZines/);
	assert.match(pagina, /<FiltrosDaBiblioteca/);
	assert.match(pagina, /visiveis\.length === 0/);
	assert.match(pagina, /visiveis\.map/);
});

test("o formulario de filtros tem rotulos, contagem e limpeza", () => {
	const filtros = ler("src/components/FiltrosDaBiblioteca/index.tsx");

	assert.match(filtros, /role="search"/);
	assert.match(filtros, /htmlFor="busca-biblioteca"/);
	assert.match(filtros, /htmlFor="filtro-dobra"/);
	assert.match(filtros, /OPCOES_DE_DOBRA\.map/);
	assert.match(filtros, /aria-live="polite"/);
	assert.match(filtros, /Limpar filtros/);
});

test("as categorias viram botoes horizontais, nao um combobox", () => {
        const filtros = ler("src/components/FiltrosDaBiblioteca/index.tsx");

        assert.match(filtros, /id="filtro-categoria"/);
        assert.match(filtros, /role="group"/);
        assert.match(filtros, /aria-label="Filtrar por categoria"/);
        assert.match(filtros, /aria-pressed=\{ativa\}/);
        assert.match(filtros, /TODAS_AS_CATEGORIAS/);
        assert.match(filtros, /SEM_CATEGORIA/);
        assert.match(filtros, /categorias\.map/);
        assert.match(filtros, /data-testid="filtro-categoria"/);
        assert.match(filtros, /overflow-x-auto/);
        assert.match(filtros, /rounded-full/);
        assert.match(filtros, /bg-\[var\(--orange\)\]/);
        assert.ok(!/<select[^>]*id="filtro-categoria"/.test(filtros), "a categoria ainda usa select");
});

test("a biblioteca leva a categoria para a API e mantem o filtro na tela", () => {
        const pagina = ler("src/components/BibliotecaDaHome/index.tsx");

        assert.match(pagina, /listarCategorias\(\)/);
        assert.match(pagina, /listarBiblioteca\(categoria === TODAS_AS_CATEGORIAS \? null : categoria\)/);
        assert.match(pagina, /categoria=\{categoria\}/);
        assert.match(pagina, /categorias=\{categorias\}/);
        assert.match(pagina, /onCategoria=\{trocarCategoria\}/);
        assert.match(pagina, /busca\.get\("categoria"\)/);
        assert.match(pagina, /const \[categoria, setCategoria\] = useState\(categoriaDaUrl\)/);
        assert.match(pagina, /parametros\.set\("categoria", proxima\)/);
        assert.match(pagina, /setCategoria\(proxima\)/);
        assert.match(pagina, /window\.history\.replaceState/);
        assert.ok(
                !/roteador\.replace\(`\$\{caminho\}/.test(pagina),
                "trocar categoria nao pode navegar e desmontar a biblioteca"
        );
});

test("os filtros ficam montados enquanto a listagem carrega", () => {
        const pagina = ler("src/components/BibliotecaDaHome/index.tsx");

        assert.match(pagina, /aba === "biblioteca" \? \(\s*<FiltrosDaBiblioteca/);
        assert.ok(
                !pagina.includes('aba === "biblioteca" && !carregando'),
                "carregar a lista nao pode desmontar os filtros e as categorias"
        );
});

test("a sentinela de todas as categorias nao colide com um slug real", () => {
        assert.equal(TODAS_AS_CATEGORIAS, "todas");
});
