import { test } from "node:test";
import assert from "node:assert/strict";
import { PDFDocument, StandardFonts } from "pdf-lib";

const {
        createDraft,
        draftIssues,
        poemPages,
        setPoemBlocks,
        setPoemShapes,
        stepStatus,
} = await import("../src/domain/index.ts");
const { mmToPt } = await import("../src/lib/pdf/layout.ts");
const { panelSize, templateFor } = await import("../src/lib/pdf/templates.ts");

const pdfDoc = await PDFDocument.create();
const regular = await pdfDoc.embedFont(StandardFonts.Helvetica);
const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
const fonts = { title: bold, body: regular };
const painel = panelSize(templateFor("banner-a4"));
const margem = mmToPt(5);
const layout = { panel: painel, inset: margem, fonts };

const bloco = {
        id: "block-1",
        kind: "text",
        text: "texto curto",
        x: margem,
        y: margem,
        width: 200,
        height: 80,
        font: "geistSans",
        size: 12,
        color: 0,
        align: "left",
        z: 0,
        locked: false,
};

const forma = {
        id: "shape-1",
        kind: "line",
        x: margem,
        y: margem,
        width: 120,
        height: 40,
        thickness: 1,
        color: 0.2,
        z: 0,
        locked: false,
};

function draftCom(blocks = [], shapes = []) {
        let draft = {
                ...createDraft(),
                cover: { ...createDraft().cover, title: "Zine", author: "Steve" },
        };
        const poema = poemPages(draft.doc)[0];

        if (blocks.length > 0) {
                draft = { ...draft, doc: setPoemBlocks(draft.doc, poema.id, blocks) };
        }

        if (shapes.length > 0) {
                draft = { ...draft, doc: setPoemShapes(draft.doc, poema.id, shapes) };
        }

        return draft;
}

test("bloco dentro da margem nao vira pendencia", () => {
        const issues = draftIssues(draftCom([bloco]), {}, layout);

        assert.equal(issues.some((issue) => issue.id.startsWith("poem-safety")), false);
});

test("bloco encostado na margem ainda esta seguro", () => {
        const dentro = {
                ...bloco,
                width: painel.width - margem * 2,
                height: painel.height - margem * 2,
        };
        const issues = draftIssues(draftCom([dentro]), {}, layout);

        assert.equal(issues.some((issue) => issue.id.startsWith("poem-safety")), false);
});

test("bloco fora da margem vira pendencia na revisao", () => {
        const draft = draftCom([{ ...bloco, x: 0 }]);
        const aviso = draftIssues(draft, {}, layout).find(
                (issue) => issue.id === "poem-safety-page-1"
        );

        assert.ok(aviso);
        assert.equal(aviso.severity, "warning");
        assert.equal(aviso.step, "poems");
        assert.match(aviso.message, /1 elemento fora da margem de segurança/);
        assert.equal(stepStatus(draft, "poems", {}, layout), "pending");
});

test("bloco que passa da borda direita ou inferior tambem avisa", () => {
        for (const posicao of [
                { x: painel.width - 20 },
                { y: painel.height - 20 },
        ]) {
                const issues = draftIssues(
                        draftCom([{ ...bloco, ...posicao }]),
                        {},
                        layout
                );

                assert.ok(
                        issues.some((issue) => issue.id === "poem-safety-page-1"),
                        JSON.stringify(posicao)
                );
        }
});

test("forma fora da margem tambem vira pendencia", () => {
        const aviso = draftIssues(draftCom([], [{ ...forma, x: 0 }]), {}, layout).find(
                (issue) => issue.id === "poem-safety-page-1"
        );

        assert.ok(aviso);
        assert.match(aviso.message, /fora da margem de segurança/);
});

test("texto que estoura o bloco vira pendencia", () => {
        const aviso = draftIssues(
                draftCom([
                        {
                                ...bloco,
                                text: "uma frase longa o bastante para quebrar em mais de uma linha dentro do bloco",
                                width: 80,
                                height: 20,
                        },
                ]),
                {},
                layout
        ).find((issue) => issue.id === "poem-text-overflow-page-1");

        assert.ok(aviso);
        assert.equal(aviso.severity, "warning");
        assert.equal(aviso.step, "poems");
        assert.match(aviso.message, /1 bloco com texto estourando/);
});

test("texto curto em bloco alto nao vira pendencia", () => {
        const issues = draftIssues(draftCom([bloco]), {}, layout);

        assert.equal(
                issues.some((issue) => issue.id === "poem-text-overflow-page-1"),
                false
        );
});

test("sem fontes a area segura e checada, mas o estouro nao", () => {
        const draft = draftCom([
                {
                        ...bloco,
                        x: 0,
                        text: "uma frase longa o bastante para quebrar em mais de uma linha",
                        width: 80,
                        height: 20,
                },
        ]);
        const issues = draftIssues(draft, {}, { panel: painel, inset: margem });

        assert.ok(issues.some((issue) => issue.id === "poem-safety-page-1"));
        assert.equal(
                issues.some((issue) => issue.id === "poem-text-overflow-page-1"),
                false
        );
});

test("a geometria padrao usa a dobra e a margem do rascunho", () => {
        const draft = draftCom([{ ...bloco, x: 0 }]);

        assert.ok(
                draftIssues(draft).some((issue) => issue.id === "poem-safety-page-1")
        );
});
