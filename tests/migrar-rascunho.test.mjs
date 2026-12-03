import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("..", import.meta.url));

const { deveOfertarMigracao, draftTemConteudo, createDraft, setPoemField, poemPages } =
	await import("../src/domain/index.ts");

const {
	DRAFT_STORAGE_KEY,
	MIGRACAO_KEY,
	clearDraft,
	decisaoDeMigracao,
	limparDecisao,
	loadDraft,
	registrarDecisao,
	saveDraft,
} = await import("../src/lib/draft-storage.ts");

function ler(rel) {
	return readFileSync(join(raiz, rel), "utf8");
}

function memoria() {
	const mapa = new Map();
	return {
		getItem: (chave) => (mapa.has(chave) ? mapa.get(chave) : null),
		setItem: (chave, valor) => mapa.set(chave, valor),
		removeItem: (chave) => mapa.delete(chave),
	};
}

test("capa so com autoria nao e conteudo a migrar", () => {
	const draft = createDraft();
	draft.cover.author = "Steve";

	assert.equal(draftTemConteudo(draft), false);
});

test("titulo ou texto escrito contam como conteudo", () => {
	const comTitulo = createDraft();
	comTitulo.cover.title = "Zine";

	const comTexto = createDraft();
	const poema = poemPages(comTexto.doc)[0];
	comTexto.doc = setPoemField(comTexto.doc, poema.id, "body", "verso");

	assert.equal(draftTemConteudo(comTitulo), true);
	assert.equal(draftTemConteudo(comTexto), true);
});

test("a oferta exige rascunho local, sessao, conta gravada e nenhuma decisao", () => {
	const base = {
		tinhaRascunhoLocal: true,
		autenticado: true,
		contaGravada: true,
		decisao: null,
	};

	assert.equal(deveOfertarMigracao(base), true);
});

test("sem conta gravada a oferta nao aparece", () => {
	// Aceitar antes da gravacao apagaria o unico exemplar se o POST falhasse.
	assert.equal(
		deveOfertarMigracao({
			tinhaRascunhoLocal: true,
			autenticado: true,
			contaGravada: false,
			decisao: null,
		}),
		false
	);
});

test("qualquer condicao faltando cala a oferta", () => {
	const base = {
		tinhaRascunhoLocal: true,
		autenticado: true,
		contaGravada: true,
		decisao: null,
	};

	for (const chave of ["tinhaRascunhoLocal", "autenticado", "contaGravada"]) {
		assert.equal(deveOfertarMigracao({ ...base, [chave]: false }), false, chave);
	}

	assert.equal(deveOfertarMigracao({ ...base, decisao: "aceito" }), false, "aceito");
	assert.equal(deveOfertarMigracao({ ...base, decisao: "recusado" }), false, "recusado");
});

test("a decisao fica guardada e nao some ao apagar o rascunho", () => {
	const storage = memoria();

	assert.equal(decisaoDeMigracao(storage), null);

	registrarDecisao(storage, "recusado");
	assert.equal(decisaoDeMigracao(storage), "recusado");

	// Apagar o rascunho nao pode apagar a decisao: senao a oferta voltaria.
	saveDraft(storage, createDraft());
	clearDraft(storage);
	assert.equal(loadDraft(storage), null);
	assert.equal(decisaoDeMigracao(storage), "recusado");

	limparDecisao(storage);
	assert.equal(decisaoDeMigracao(storage), null);
});

test("valor desconhecido na marca nao vira decisao", () => {
	const storage = memoria();
	storage.setItem(MIGRACAO_KEY, "talvez");

	assert.equal(decisaoDeMigracao(storage), null);
});

test("sem armazenamento a decisao nao quebra nada", () => {
	assert.equal(decisaoDeMigracao(null), null);
	assert.doesNotThrow(() => registrarDecisao(null, "aceito"));
	assert.doesNotThrow(() => limparDecisao(null));
});

test("a marca nao colide com a chave do rascunho", () => {
	assert.notEqual(MIGRACAO_KEY, DRAFT_STORAGE_KEY);
});

test("aceitar apaga o rascunho local e registra a decisao", () => {
	const hook = ler("src/hooks/useMigrarRascunho.ts");
	const aceitar = hook.slice(hook.indexOf("const aceitar"), hook.indexOf("const recusar"));

	assert.match(aceitar, /clearDraft\(storage\)/, "a copia do navegador precisa sair");
	assert.match(aceitar, /registrarDecisao\(storage, "aceito"\)/);
});

test("recusar guarda a decisao sem apagar o rascunho", () => {
	const hook = ler("src/hooks/useMigrarRascunho.ts");
	const recusar = hook.slice(hook.indexOf("const recusar"));

	assert.match(recusar, /registrarDecisao\(lerStorage\(\), "recusado"\)/);
	assert.ok(!recusar.includes("clearDraft"), "recusar mantem a copia do navegador");
});

test("o editor so oferece depois de ler o rascunho do navegador", () => {
	const editor = ler("src/hooks/useZineEditor.ts");

	assert.match(editor, /useMigrarRascunho\(/);
	assert.match(editor, /contaGravada: conta\.estado === "salvo"/);
	assert.match(editor, /setDecisaoMigracao\(decisaoDeMigracao\(storage\.current\)\)/);
});

test("o aviso aparece na tela do editor", () => {
	const wizard = ler("src/components/ZineWizard/index.tsx");

	assert.match(wizard, /<AvisoMigracao migracao=\{editor\.migracao\} \/>/);
});

test("o aviso so renderiza quando ha oferta", () => {
	const aviso = ler("src/components/AvisoMigracao/index.tsx");

	assert.match(aviso, /if \(!migracao\.oferta\)/);
});

test("o aviso nao promete apagar sem confirmar a conta", () => {
	const aviso = ler("src/components/AvisoMigracao/index.tsx");

	// A frase precisa dizer que o texto ja esta na conta antes de oferecer apagar.
	assert.match(aviso, /já foi para a sua conta/);
	assert.match(aviso, /Manter aqui também/);
});
