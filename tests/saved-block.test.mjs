import { test } from "node:test";
import assert from "node:assert/strict";

const {
	SAVED_BLOCK_VERSION,
	insertSavedBlock,
	savedBlockContentFrom,
	savedBlockContentFromPage,
} = await import("../src/domain/index.ts");

const bloco = {
	id: "block-1",
	kind: "title",
	text: "Título reaproveitado",
	x: 10,
	y: 20,
	width: 120,
	height: 40,
	font: "geistSans",
	size: 18,
	color: 0.1,
	align: "left",
	z: 2,
	locked: false,
};

const forma = {
	id: "shape-1",
	kind: "rect",
	x: 5,
	y: 5,
	width: 80,
	height: 50,
	thickness: 1.5,
	color: 0.4,
	z: 1,
	locked: false,
};

const conteudo = {
	version: SAVED_BLOCK_VERSION,
	blocks: [bloco],
	shapes: [forma],
};

test("salvar uma pagina guarda blocos e formas com a versao atual", () => {
	const salvo = savedBlockContentFromPage([bloco], [forma]);

	assert.deepEqual(salvo, conteudo);
});

test("pagina sem blocos nem formas nao vira conjunto salvo", () => {
	assert.equal(savedBlockContentFromPage([], []), null);
	assert.equal(savedBlockContentFromPage(undefined, undefined), null);
});

test("conteudo salvo aceita a versao atual e recusa versao futura", () => {
	assert.deepEqual(savedBlockContentFrom(conteudo), conteudo);
	assert.equal(
		savedBlockContentFrom({ ...conteudo, version: SAVED_BLOCK_VERSION + 1 }),
		null
	);
});

test("conteudo vazio ou malformado e recusado", () => {
	assert.equal(savedBlockContentFrom(null), null);
	assert.equal(savedBlockContentFrom({ blocks: [], shapes: [] }), null);
	assert.equal(savedBlockContentFrom({ blocks: "nao-e-lista", shapes: [] }), null);
});

test("inserir recria ids e coloca o conjunto acima das camadas existentes", () => {
	const existente = { ...bloco, id: "block-1", z: 0 };
	const existenteForma = { ...forma, id: "shape-1", z: 4 };
	const resultado = insertSavedBlock(
		conteudo,
		[existente],
		[existenteForma]
	);

	assert.deepEqual(
		resultado.blocks.map((item) => item.id),
		["block-1", "block-2"],
		"o bloco novo nao pode reutilizar o id da pagina"
	);
	assert.deepEqual(
		resultado.shapes.map((item) => item.id),
		["shape-1", "shape-2"],
		"a forma nova nao pode reutilizar o id da pagina"
	);

	const inserido = resultado.blocks[1];
	const formaInserida = resultado.shapes[1];

	assert.equal(inserido.text, bloco.text);
	assert.equal(formaInserida.kind, forma.kind);
	assert.equal(formaInserida.z, 5, "a forma de z menor entra primeiro");
	assert.equal(inserido.z, 6, "o bloco de z maior entra depois");
	assert.ok(inserido.z > existenteForma.z);
});

test("inserir nao altera o conjunto salvo", () => {
	const antes = structuredClone(conteudo);

	insertSavedBlock(conteudo, [], []);

	assert.deepEqual(conteudo, antes);
});

test("inserir duas vezes cria ids diferentes na mesma pagina", () => {
	const primeira = insertSavedBlock(conteudo, [], []);
	const segunda = insertSavedBlock(conteudo, primeira.blocks, primeira.shapes);

	assert.deepEqual(
		segunda.blocks.map((item) => item.id),
		["block-1", "block-2"]
	);
	assert.deepEqual(
		segunda.shapes.map((item) => item.id),
		["shape-1", "shape-2"]
	);
});
