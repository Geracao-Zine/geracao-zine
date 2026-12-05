import { test } from "node:test";
import assert from "node:assert/strict";
import { PDFArray, PDFDict, PDFDocument, PDFName, StandardFonts } from "pdf-lib";

const {
        DEFAULT_QR_BLOCK_HEIGHT,
        DEFAULT_QR_BLOCK_WIDTH,
        addQrBlock,
        qrBlockFrom,
        qrBlocksFrom,
        qrUrlFrom,
        updateQrBlock,
} = await import("../src/domain/qr-block.ts");
const { qrMatrix, qrRuns } = await import("../src/lib/qr.ts");
const { qrBlockRect } = await import("../src/lib/pdf/qr-block.ts");
const { createDraft, draftIssues, parseDraft, serializeDraft } = await import(
        "../src/domain/draft.ts"
);
const { EMPTY_PAGE_FIELDS } = await import("../src/domain/page.ts");
const { layoutPreview } = await import("../src/lib/preview/index.ts");
const { generateZinePdf } = await import("../src/lib/pdf/zine.ts");

const documento = await PDFDocument.create();
const regular = await documento.embedFont(StandardFonts.Helvetica);
const fonts = { title: regular, subtitle: regular, date: regular, body: regular };
const pagina = { title: "Título", subtitle: "Subtítulo", date: "19/11/2026", body: "um verso" };
const painel = { width: 300, height: 500 };
const url = "https://example.com/poema";

function bloco(extra = {}) {
        return qrBlockFrom(
                {
                        id: "qr-1",
                        url,
                        label: "Ouça o poema",
                        x: 20,
                        y: 30,
                        width: 120,
                        height: 140,
                        z: 2,
                        ...extra,
                },
                "qr-1"
        );
}

test("qrUrlFrom normaliza http e https e recusa o resto", () => {
        assert.equal(qrUrlFrom(" https://example.com/poema "), "https://example.com/poema");
        assert.equal(qrUrlFrom("http://example.com"), "http://example.com/");
        assert.equal(qrUrlFrom("ftp://example.com/arquivo.pdf"), "");
        assert.equal(qrUrlFrom("javascript:alert(1)"), "");
        assert.equal(qrUrlFrom(""), "");
});

test("qrBlocksFrom le o rascunho e descarta ids repetidos", () => {
        const blocos = qrBlocksFrom([
                { id: "qr-1", url, label: "Um", width: -10, height: 0 },
                { id: "qr-1", url: "https://example.com/dois", label: "Dois" },
                { id: "", url, label: "Três" },
                "invalido",
        ]);

        assert.equal(blocos.length, 2);
        assert.equal(blocos[0].id, "qr-1");
        assert.equal(blocos[0].width, 1);
        assert.equal(blocos[0].height, 1);
        assert.equal(blocos[1].id, "qr-3");
});

test("addQrBlock posiciona o bloco e sobe a camada", () => {
        const blocos = addQrBlock([], painel, 4);

        assert.equal(blocos.length, 1);
        assert.equal(blocos[0].id, "qr-1");
        assert.ok(blocos[0].z >= 4);
        assert.ok(blocos[0].x > painel.width / 2);
        assert.ok(blocos[0].y > painel.height / 2);
});

test("updateQrBlock limita tamanho e preserva o texto durante a edicao", () => {
        const blocos = updateQrBlock([bloco()], "qr-1", { width: 0, height: -3, label: "  Novo  " });

        assert.equal(blocos[0].width, 1);
        assert.equal(blocos[0].height, 1);
        assert.equal(blocos[0].label, "Novo");
});

test("qrBlockRect reserva a faixa do rotulo e centraliza o quadrado", () => {
        const elemento = qrBlockRect(bloco(), painel.width, painel.height);

        assert.equal(elemento.type, "qr");
        assert.equal(elemento.rect.width, 120);
        assert.ok(elemento.content.qr.width < elemento.rect.height);
        assert.equal(elemento.content.qr.width, elemento.content.qr.height);
        assert.equal(
                elemento.content.qr.x + elemento.content.qr.width / 2,
                elemento.rect.x + elemento.rect.width / 2
        );

        const semRotulo = qrBlockRect(bloco({ label: "" }), painel.width, painel.height);

        assert.equal(semRotulo.content.qr.height, semRotulo.content.qr.width);
        assert.equal(semRotulo.content.qr.y, semRotulo.rect.y);
});

test("qrMatrix so gera codigo para link http e qrRuns respeita a zona de silencio", () => {
        assert.equal(qrMatrix("ftp://example.com"), null);
        assert.equal(qrMatrix(""), null);

        const matrix = qrMatrix(url);
        assert.ok(matrix && matrix.size > 0);

        const elemento = qrBlockRect(bloco(), painel.width, painel.height);
        const runs = qrRuns(matrix, elemento.content.qr);

        assert.ok(runs.length > 0);
        assert.ok(runs.every((run) => run.x >= elemento.content.qr.x));
        assert.ok(runs.every((run) => run.y >= elemento.content.qr.y));
        assert.ok(
                runs.every(
                        (run) =>
                                run.x + run.width <=
                                elemento.content.qr.x + elemento.content.qr.width + 0.0001
                )
        );
        assert.ok(
                runs.every(
                        (run) =>
                                run.y + run.height <=
                                elemento.content.qr.y + elemento.content.qr.height + 0.0001
                )
        );
});

test("o preview usa a mesma geometria do bloco", () => {
        const layout = layoutPreview(
                { ...pagina },
                fonts,
                painel,
                0,
                null,
                [],
                [],
                false,
                [],
                [bloco()]
        );
        const elemento = layout[0].elements.find((item) => item.type === "qr");
        const corpo = layout[0].elements.find(
                (item) => item.type === "text" && item.content.role === "body"
        );

        assert.ok(elemento);
        assert.equal(elemento.rect.width, 120);
        assert.equal(elemento.content.value, url);
        assert.ok(corpo);
        assert.ok(corpo.content.lines.some((line) => line.text === "um verso"));
});

test("o PDF anexa um atalho para cada link distinto", async () => {
        const bytes = await generateZinePdf({
                coverTitle: "Capa",
                authorName: "Autora",
                titleFont: "geistMono",
                authorFont: "geistSans",
                date: "19/11/2026",
                format: "banner-a4",
                printMode: "simplex",
                poems: [
                        {
                                ...pagina,
                                qrBlocks: [
                                        bloco(),
                                        bloco({ id: "qr-2", label: "Outro" }),
                                        bloco({ id: "qr-3", url: "https://example.com/outro" }),
                                ],
                        },
                ],
        });

        const pdf = await PDFDocument.load(bytes);
        const names = pdf.catalog.lookup(PDFName.of("Names"), PDFDict);
        const embedded = names.lookup(PDFName.of("EmbeddedFiles"), PDFDict);
        const anexos = embedded.lookup(PDFName.of("Names"), PDFArray);

        // O mesmo link repetido vira um anexo so; o segundo link entra.
        assert.equal(anexos.size(), 4);
});

test("o rascunho guarda e recupera os blocos de arquivo", () => {
        const rascunho = createDraft();
        rascunho.doc = {
                pages: [
                        {
                                id: "page-1",
                                kind: "poem",
                                ...EMPTY_PAGE_FIELDS,
                                body: "um verso",
                                qrBlocks: [bloco()],
                        },
                ],
                sequence: 1,
        };

        const recarregado = parseDraft(serializeDraft(rascunho));

        assert.ok(recarregado);

        const pagina = recarregado.doc.pages.find((page) => page.kind === "poem");

        assert.ok(pagina);
        assert.equal(pagina.qrBlocks.length, 1);
        assert.equal(pagina.qrBlocks[0].url, url);
});

test("o rascunho avisa quando o arquivo nao tem link valido", () => {
        const rascunho = createDraft();
        rascunho.doc = {
                pages: [
                        {
                                id: "page-1",
                                kind: "poem",
                                ...EMPTY_PAGE_FIELDS,
                                body: "um verso",
                                qrBlocks: [bloco({ url: "" })],
                        },
                ],
                sequence: 1,
        };

        const issues = draftIssues(rascunho);

        assert.ok(issues.some((issue) => issue.id === "poem-qr-link-page-1"));
});

test("qrBlockFrom usa os padroes quando o rascunho nao tem os campos", () => {
        const bloco = qrBlockFrom({}, "qr-9", 3);

        assert.equal(bloco.width, DEFAULT_QR_BLOCK_WIDTH);
        assert.equal(bloco.height, DEFAULT_QR_BLOCK_HEIGHT);
        assert.equal(bloco.z, 3);
        assert.equal(bloco.locked, false);
});
