import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { PDFDocument, StandardFonts } from "pdf-lib";

const raiz = fileURLToPath(new URL("..", import.meta.url));

globalThis.fetch = async (url) => {
        const bytes = readFileSync(join(raiz, "public", url));
        return {
                ok: true,
                status: 200,
                arrayBuffer: async () =>
                        bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
        };
};

const { templateInicialFor } = await import("../src/lib/pdf/template-inicial.ts");
const { TEMPLATES, panelSize } = await import("../src/lib/pdf/templates.ts");
const { generateZinePdf } = await import("../src/lib/pdf/zine.ts");
const { imposePoems } = await import("../src/lib/pdf/imposition.ts");
const { layoutPanelElements } = await import("../src/lib/pdf/panel.ts");
const { updateTextBlock } = await import("../src/domain/index.ts");

const pdfDoc = await PDFDocument.create();
const fonte = await pdfDoc.embedFont(StandardFonts.Helvetica);
const fonts = { title: fonte, subtitle: fonte, date: fonte, body: fonte };

const pagina = {
        title: "Meu título",
        subtitle: "Um subtítulo",
        date: "19/11/2026",
        body: "primeiro verso\nsegundo verso",
};

function cenario(format, blocks) {
        return {
                coverTitle: "Zine",
                authorName: "Steve",
                titleFont: "geistSans",
                authorFont: "geistSans",
                date: "19/11/2026",
                format,
                printMode: "simplex",
                poems: [{ ...pagina, blocks }],
        };
}

test("as doze dobras ganham um layout inicial com os quatro campos", () => {
        for (const id of Object.keys(TEMPLATES)) {
                const resultado = templateInicialFor(id, pagina, fonts, { font: "geistSans" });

                assert.ok(resultado, `falta o layout inicial de ${id}`);
                assert.equal(resultado.pageCount, 1, `${id} deveria caber em uma pagina`);
                assert.deepEqual(
                        resultado.blocks.map((block) => block.id),
                        ["template-title", "template-subtitle", "template-date", "template-body"],
                        `${id} precisa dos quatro blocos`
                );
                assert.equal(resultado.blocks[0].kind, "title");
                assert.ok(resultado.blocks.slice(1).every((block) => block.kind === "text"));

                const painel = panelSize(TEMPLATES[id]);

                for (const block of resultado.blocks) {
                        assert.ok(block.x >= 0 && block.y >= 0, `${id}: bloco fora do painel`);
                        assert.ok(
                                block.x + block.width <= painel.width + 1e-9,
                                `${id}: bloco passa da largura`
                        );
                        assert.ok(
                                block.y + block.height <= painel.height + 1e-9,
                                `${id}: bloco passa da altura`
                        );
                        assert.equal(block.font, "geistSans");
                }
        }
});

test("o layout inicial preserva os campos e cria blocos mesmo na pagina vazia", () => {
        const resultado = templateInicialFor("banner-a4", pagina, fonts);

        assert.deepEqual(
                resultado.blocks.map((block) => block.text),
                [pagina.title, pagina.subtitle, pagina.date, pagina.body]
        );

        const vazio = templateInicialFor(
                "banner-a4",
                { title: "", subtitle: "", date: "", body: "" },
                fonts
        );

        assert.equal(vazio.blocks.length, 4);
        assert.ok(vazio.blocks.every((block) => block.text === ""));
});

test("a margem de seguranca entra na geometria do layout inicial", () => {
        const resultado = templateInicialFor("banner-a4", pagina, fonts, { inset: 20 });
        const painel = panelSize(TEMPLATES["banner-a4"]);

        assert.equal(resultado.blocks[0].x, 20);
        assert.equal(resultado.blocks[0].y, 20);
        assert.ok(resultado.blocks[0].width <= painel.width - 40);
});

test("texto que passa de uma pagina nao vira template", () => {
        const corpo = Array.from({ length: 100 }, (_, i) => `verso ${i + 1}`).join("\n");
        const resultado = templateInicialFor(
                "mini-zine",
                { title: "Longo", subtitle: "", date: "", body: corpo },
                fonts
        );

        assert.ok(resultado.pageCount > 1);
});

test("margem e numeracao sem espaco recusam o template", () => {
        const resultado = templateInicialFor("mini-zine-16", pagina, fonts, {
                inset: 28,
                pageNumbers: true,
        });

        assert.equal(resultado.blocks.length, 0);
});

test("aplicar o layout e editar um bloco mantem a imposicao", () => {
        for (const id of Object.keys(TEMPLATES)) {
                const base = templateInicialFor(id, pagina, fonts, { font: "geistSans" });
                const editado = updateTextBlock(base.blocks, "template-title", {
                        text: "Título editado",
                });
                const antes = imposePoems(TEMPLATES[id], [{ ...pagina, blocks: base.blocks }], fonts);
                const depois = imposePoems(TEMPLATES[id], [{ ...pagina, blocks: editado }], fonts);

                assert.equal(depois.length, antes.length, `${id}: numero de faces mudou`);
                assert.deepEqual(
                        depois.map((face) => face.panels.length),
                        antes.map((face) => face.panels.length),
                        `${id}: slots por face mudaram`
                );

                const painel = panelSize(TEMPLATES[id]);
                const [layout] = layoutPanelElements(
                        { ...pagina, blocks: editado },
                        fonts,
                        painel.height,
                        painel.width
                );
                const textos = layout.elements
                        .filter((element) => element.type === "text")
                        .flatMap((element) => element.content.lines.map((line) => line.text));

                assert.ok(textos.includes("Título editado"), `${id}: edicao nao chegou ao layout`);
        }
});

test("as doze dobras continuam gerando PDF com o layout inicial", async () => {
        for (const id of Object.keys(TEMPLATES)) {
                const resultado = templateInicialFor(id, pagina, fonts, { font: "geistSans" });
                const bytes = await generateZinePdf(cenario(id, resultado.blocks));
                const pdf = await PDFDocument.load(bytes);

                assert.equal(
                        new TextDecoder().decode(bytes.slice(0, 5)),
                        "%PDF-",
                        `${id}: assinatura invalida`
                );
                assert.ok(pdf.getPageCount() >= 1, `${id}: PDF sem paginas`);
        }
});

test("o cartao de poesia oferece o layout de exemplo", () => {
        const cartao = readFileSync(join(raiz, "src/components/PoemCard/index.tsx"), "utf8");
        const hook = readFileSync(join(raiz, "src/hooks/useZineEditor.ts"), "utf8");

        assert.match(cartao, /onApplyTemplate\(id\)/);
        assert.match(cartao, /Aplicar layout de exemplo/);
        assert.match(cartao, /Reaplicar layout de exemplo/);
        assert.match(hook, /templateInicialFor/);
        assert.match(hook, /applyPoemTemplate/);
});
