import { test } from "node:test";
import assert from "node:assert/strict";

const {
	DRAFT_VERSION,
	LAYOUT_VERSION,
	createDraft,
	migrateDraft,
	parseDraft,
	poemPages,
	serializeDraft,
	setPoemBlocks,
	setPoemField,
	setPoemImageBlocks,
	setPoemShapes,
} = await import("../src/domain/index.ts");
const { draftDoZine } = await import("../src/lib/zines/client.ts");

const bloco = {
	id: "block-1",
	kind: "text",
	text: "texto do bloco",
	x: 20,
	y: 30,
	width: 120,
	height: 60,
	font: "geistSans",
	size: 12,
	color: 0,
	align: "left",
	z: 0,
	locked: false,
};

const forma = {
	id: "shape-1",
	kind: "rect",
	x: 40,
	y: 50,
	width: 100,
	height: 80,
	thickness: 1,
	color: 0.2,
	z: 1,
	locked: false,
};

const imagemLivre = {
	id: "image-1",
	assetId: "asset-1",
	naturalWidth: 400,
	naturalHeight: 200,
	scale: 1,
	offsetX: 0,
	offsetY: 0,
	alt: "foto",
	x: 20,
	y: 30,
	width: 180,
	height: 90,
	z: 2,
	locked: false,
};

function rascunhoComLayout() {
	const base = createDraft();
	const poema = poemPages(base.doc)[0];
	let doc = setPoemField(base.doc, poema.id, "body", "texto antigo");
	doc = setPoemBlocks(doc, poema.id, [bloco]);
	doc = setPoemShapes(doc, poema.id, [forma]);
	doc = setPoemImageBlocks(doc, poema.id, [imagemLivre]);

	return {
		...base,
		cover: { ...base.cover, title: "Zine", author: "Steve" },
		doc,
	};
}

test("rascunho novo declara as versoes atuais", () => {
	const draft = createDraft();

	assert.equal(draft.version, DRAFT_VERSION);
	assert.equal(draft.layoutVersion, LAYOUT_VERSION);
	assert.ok(DRAFT_VERSION > 1);
});

test("zine com layout salvo reabre identico", () => {
	const original = rascunhoComLayout();
	const recarregado = parseDraft(serializeDraft(original));

	assert.ok(recarregado);
	assert.equal(recarregado.version, DRAFT_VERSION);
	assert.equal(recarregado.layoutVersion, LAYOUT_VERSION);

	const poema = poemPages(recarregado.doc)[0];
	assert.equal(poema.body, "texto antigo");
	assert.deepEqual(poema.blocks, [bloco]);
	assert.deepEqual(poema.shapes, [forma]);
	assert.deepEqual(poema.imageBlocks, [imagemLivre]);
});

test("JSON de versao 1 migra sem perder o layout", () => {
	const legado = JSON.parse(serializeDraft(rascunhoComLayout()));
	legado.version = 1;
	delete legado.layoutVersion;

	const migrado = migrateDraft(JSON.stringify(legado));
	assert.ok(migrado);
	assert.equal(migrado.version, DRAFT_VERSION);
	assert.equal(migrado.layoutVersion, LAYOUT_VERSION);

	const recarregado = parseDraft(JSON.stringify(legado));
	assert.ok(recarregado);

	const poema = poemPages(recarregado.doc)[0];
	assert.equal(poema.body, "texto antigo");
	assert.deepEqual(poema.blocks, [bloco]);
	assert.deepEqual(poema.shapes, [forma]);
	assert.deepEqual(poema.imageBlocks, [imagemLivre]);
});

test("layout de schema desconhecido cai no template sem perder o texto", () => {
	const futuro = JSON.parse(serializeDraft(rascunhoComLayout()));
	futuro.layoutVersion = LAYOUT_VERSION + 1;

	const recarregado = parseDraft(JSON.stringify(futuro));
	assert.ok(recarregado);
	assert.equal(recarregado.layoutVersion, LAYOUT_VERSION);

	const poema = poemPages(recarregado.doc)[0];
	assert.equal(poema.body, "texto antigo");
	assert.equal(poema.blocks, undefined);
	assert.equal(poema.shapes, undefined);
	assert.equal(poema.imageBlocks, undefined);
});

test("layout malformado nao derruba o texto", () => {
	const corrompido = JSON.parse(serializeDraft(rascunhoComLayout()));
	corrompido.doc.pages[1].blocks = "nao e lista";
	corrompido.doc.pages[1].shapes = null;

	const recarregado = parseDraft(JSON.stringify(corrompido));
	assert.ok(recarregado);

	const poema = poemPages(recarregado.doc)[0];
	assert.equal(poema.body, "texto antigo");
	assert.equal(poema.blocks, undefined);
	assert.equal(poema.shapes, undefined);
});

test("zine guardado na conta passa pela mesma migracao", () => {
	const legado = JSON.parse(serializeDraft(rascunhoComLayout()));
	legado.version = 1;
	delete legado.layoutVersion;

	const draft = draftDoZine({
		id: "zine-1",
		title: "Zine",
		visibility: "private",
		content: legado,
		contentVersion: 1,
		slug: null,
		updatedAt: "",
		author: { id: null, name: "Steve", avatarUrl: null, username: null },
		mine: true,
		favorited: false,
	});

	assert.ok(draft);
	assert.equal(draft.version, DRAFT_VERSION);
	assert.deepEqual(poemPages(draft.doc)[0].blocks, [bloco]);
});
