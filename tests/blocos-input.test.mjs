import { test } from "node:test";
import assert from "node:assert/strict";

const { newSavedBlockFrom } = await import("../src/lib/blocos/input.ts");

const CONTEUDO = {
	version: 1,
	blocks: [
		{
			id: "block-1",
			kind: "text",
			text: "Guardado",
			x: 10,
			y: 20,
			width: 120,
			height: 40,
			font: "geistSans",
			size: 14,
			color: 0,
			align: "left",
			z: 0,
			locked: false,
		},
	],
	shapes: [],
};

function codigoDoErro(fn) {
	try {
		fn();
	} catch (error) {
		return error.code;
	}

	return null;
}

test("normaliza o nome do conjunto", () => {
	const novo = newSavedBlockFrom({ name: "  Meu conjunto  ", content: CONTEUDO });

	assert.equal(novo.name, "Meu conjunto");
	assert.deepEqual(novo.content, CONTEUDO);
});

test("recusa corpo, nome e conteudo invalidos", () => {
	assert.equal(codigoDoErro(() => newSavedBlockFrom(null)), "corpo_invalido");
	assert.equal(
		codigoDoErro(() => newSavedBlockFrom({ name: " ", content: CONTEUDO })),
		"nome_ausente"
	);
	assert.equal(
		codigoDoErro(() =>
			newSavedBlockFrom({ name: "x".repeat(81), content: CONTEUDO })
		),
		"nome_longo"
	);
	assert.equal(
		codigoDoErro(() =>
			newSavedBlockFrom({
				name: "Conjunto",
				content: { version: 1, blocks: [], shapes: [] },
			})
		),
		"conteudo_invalido"
	);
});
