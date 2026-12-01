import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import zlib from "node:zlib";
import { PDFDocument } from "pdf-lib";

const raiz = fileURLToPath(new URL("..", import.meta.url));

const {
        DEFAULT_PAGE_BACKGROUND,
        PAGE_BACKGROUND_PRESETS,
        createDoc,
        createDraft,
        hexToRgb,
        isDarkPageBackground,
        pageBackgroundFrom,
        pageBackgroundLuminance,
        pageBackgroundOrNull,
        parseDraft,
        poemPages,
        serializeDraft,
        setPoemBackground,
} = await import("../src/domain/index.ts");

const { layoutPanelElements } = await import("../src/lib/pdf/panel.ts");
const { generateZinePdf } = await import("../src/lib/pdf/zine.ts");

globalThis.fetch = async (url) => {
        const bytes = readFileSync(join(raiz, "public", url));
        return {
                ok: true,
                arrayBuffer: async () =>
                        bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
        };
};

test("o branco e o padrao e a paleta nao repete cores", () => {
        assert.equal(DEFAULT_PAGE_BACKGROUND, "#ffffff");
        assert.equal(pageBackgroundFrom(undefined), "#ffffff");
        assert.equal(pageBackgroundFrom("nao e cor"), "#ffffff");
        assert.equal(new Set(PAGE_BACKGROUND_PRESETS.map((cor) => cor.color)).size, PAGE_BACKGROUND_PRESETS.length);
});

test("pageBackgroundFrom normaliza hexadecimal curto e completo", () => {
        assert.equal(pageBackgroundFrom("#ABC"), "#aabbcc");
        assert.equal(pageBackgroundFrom("  #F5E6C8  "), "#f5e6c8");
        assert.equal(pageBackgroundFrom(null, "#123456"), "#123456");
});

test("pageBackgroundOrNull distingue ausente de invalido", () => {
        assert.equal(pageBackgroundOrNull(undefined), null);
        assert.equal(pageBackgroundOrNull(""), null);
        assert.equal(pageBackgroundOrNull("rosa"), null);
        assert.equal(pageBackgroundOrNull("#123"), "#112233");
});

test("hexToRgb e a luminancia separam papel claro de fundo escuro", () => {
        assert.deepEqual(hexToRgb("#ffffff"), { r: 1, g: 1, b: 1 });
        assert.deepEqual(hexToRgb("#000000"), { r: 0, g: 0, b: 0 });
        assert.equal(pageBackgroundLuminance("#ffffff"), 1);
        assert.equal(isDarkPageBackground("#ffffff"), false);
        assert.equal(isDarkPageBackground("#111111"), true);
});

test("a cor propria da pagina fica no zine e nao acompanha a cor do zine", () => {
        const doc = createDoc();
        const [pagina] = poemPages(doc);

        const comCor = setPoemBackground(doc, pagina.id, "#dbe7ff");
        assert.equal(poemPages(comCor)[0].background, "#dbe7ff");

        const semCor = setPoemBackground(comCor, pagina.id, null);
        assert.equal(poemPages(semCor)[0].background, undefined);
});

test("o rascunho guarda a cor do zine e a sobrescrita da pagina", () => {
        const draft = createDraft();
        const [pagina] = poemPages(draft.doc);

        const original = {
                ...draft,
                background: "#f5e6c8",
                doc: setPoemBackground(draft.doc, pagina.id, "#dbe7ff"),
        };
        const restaurado = parseDraft(serializeDraft(original));

        assert.ok(restaurado);
        assert.equal(restaurado.background, "#f5e6c8");
        assert.equal(poemPages(restaurado.doc)[0].background, "#dbe7ff");
});

test("rascunho antigo sem cor abre em branco", () => {
        const restaurado = parseDraft(JSON.stringify({ cover: { title: "Antigo" } }));

        assert.ok(restaurado);
        assert.equal(restaurado.background, DEFAULT_PAGE_BACKGROUND);
        assert.equal(poemPages(restaurado.doc)[0].background, undefined);
});

test("o layout do painel carrega a cor de fundo", () => {
        const fonte = {
                widthOfTextAtSize: (texto) => texto.length * 8,
        };
        const fontes = { title: fonte, subtitle: fonte, date: fonte, body: fonte };

        const [comCor] = layoutPanelElements(
                { title: "Título", subtitle: "", date: "", body: "verso", background: "#f5e6c8" },
                fontes
        );

        assert.equal(comCor.background, "#f5e6c8");
});

test("o PDF pinta a capa e a pagina com as cores resolvidas", async () => {
        const bytes = await generateZinePdf({
                coverTitle: "Capa",
                authorName: "Autora",
                titleFont: "geistMono",
                authorFont: "geistSans",
                date: "",
                format: "banner-a4",
                background: "#f5e6c8",
                poems: [
                        {
                                title: "Poesia",
                                subtitle: "",
                                date: "",
                                body: "um verso",
                                background: "#dbe7ff",
                        },
                ],
        });
        const doc = await PDFDocument.load(bytes);

        const conteudo = (pagina) => {
                const ref = pagina.node.Contents().array[0];
                const stream = doc.context.lookup(ref);

                return Buffer.from(zlib.inflateSync(stream.contents)).toString("latin1");
        };

        assert.match(conteudo(doc.getPage(0)), /0\.9607843137254902 0\.9019607843137255 0\.7843137254901961 rg/);
        assert.match(conteudo(doc.getPage(1)), /0\.8588235294117647 0\.9058823529411765 1 rg/);
});
