import assert from "node:assert/strict";
import { test } from "node:test";

const {
        LAYOUT_VERSION,
        createDraft,
        draftIssues,
        parseDraft,
        poemPages,
        serializeDraft,
        setPoemField,
        stepStatus,
} = await import("../src/domain/index.ts");

function rascunhoCompleto() {
        const draft = createDraft();
        const poema = poemPages(draft.doc)[0];

        draft.cover.title = "Zine";
        draft.cover.author = "Steve";
        draft.doc = setPoemField(draft.doc, poema.id, "title", "Poema");
        draft.doc = setPoemField(draft.doc, poema.id, "body", "um verso");

        return { draft, poema };
}

test("rascunho sem poesias avisa que nao ha o que diagramar", () => {
        const draft = createDraft();

        draft.cover.title = "Zine";
        draft.cover.author = "Steve";
        draft.doc = { pages: [{ id: "cover", kind: "cover" }], sequence: 0 };

        const aviso = draftIssues(draft).find((issue) => issue.id === "no-poems");

        assert.ok(aviso);
        assert.equal(aviso.severity, "error");
        assert.equal(aviso.step, "poems");
});

test("imagem de poesia sem descricao gera aviso", () => {
        const { draft, poema } = rascunhoCompleto();

        draft.images = {
                [poema.id]: {
                        assetId: "asset-1",
                        naturalWidth: 400,
                        naturalHeight: 200,
                        scale: 1,
                        offsetX: 0,
                        offsetY: 0,
                        alt: "",
                },
        };

        const aviso = draftIssues(draft).find(
                (issue) => issue.id === `poem-image-alt-${poema.id}`
        );

        assert.ok(aviso);
        assert.equal(aviso.severity, "warning");
});

test("rascunho sem layoutVersion continua aceitando o layout atual", () => {
        const { draft } = rascunhoCompleto();
        const semVersao = JSON.parse(serializeDraft(draft));

        delete semVersao.layoutVersion;

        const lido = parseDraft(JSON.stringify(semVersao));

        assert.ok(lido);
        assert.equal(lido.layoutVersion, LAYOUT_VERSION);
});

test("descricoes de imagem invalidas e paginas que nao sao objeto sao descartadas", () => {
        const { draft, poema } = rascunhoCompleto();
        const bruto = JSON.parse(serializeDraft(draft));

        bruto.imageDescriptions = { "": "vazio", [poema.id]: 42, "outra": "texto" };
        bruto.doc.pages = [null, "x", ...bruto.doc.pages];

        const lido = parseDraft(JSON.stringify(bruto));

        assert.ok(lido);
        assert.deepEqual(lido.imageDescriptions, { outra: "texto" });
        assert.equal(lido.doc.pages[0].kind, "cover");
        assert.equal(poemPages(lido.doc).length, 1);
});

test("a revisao fica bloqueada, pendente ou concluida conforme os avisos", () => {
        const vazio = createDraft();

        vazio.cover.title = "Zine";
        vazio.cover.author = "Steve";
        vazio.doc = { pages: [{ id: "cover", kind: "cover" }], sequence: 0 };

        assert.equal(stepStatus(vazio, "review"), "blocked");

        const { draft: comAviso, poema } = rascunhoCompleto();

        comAviso.images = {
                [poema.id]: {
                        assetId: "asset-1",
                        naturalWidth: 400,
                        naturalHeight: 200,
                        scale: 1,
                        offsetX: 0,
                        offsetY: 0,
                        alt: "",
                },
        };

        assert.equal(stepStatus(comAviso, "review"), "pending");

        const { draft: pronto } = rascunhoCompleto();

        assert.equal(stepStatus(pronto, "review"), "done");
});
