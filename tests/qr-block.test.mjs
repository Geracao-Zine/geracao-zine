import { test } from "node:test";
import assert from "node:assert/strict";
import { inflateSync } from "node:zlib";
import { PDFArray, PDFDict, PDFDocument, PDFName, PDFRawStream, StandardFonts } from "pdf-lib";

const {
        DEFAULT_QR_BLOCK_HEIGHT,
        DEFAULT_QR_BLOCK_WIDTH,
        addQrBlock,
        createQrBlock,
        moveQrBlockLayer,
        nextQrBlockId,
        placeQrBlock,
        qrBlockFrom,
        qrBlocksFrom,
        qrLabelFrom,
        QR_LABEL_MAX_LENGTH,
        QR_URL_MAX_LENGTH,
        qrUrlFrom,
        qrUrlTextFrom,
        removeQrBlock,
        toggleQrBlockLock,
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

test("qrUrlFrom recusa valor que nao e texto e URL malformada", () => {
        assert.equal(qrUrlFrom(null), "");
        assert.equal(qrUrlFrom(42), "");
        assert.equal(qrUrlFrom("nao e url"), "");
        assert.equal(qrUrlFrom("https://"), "");
});

test("qrUrlTextFrom e qrLabelFrom limitam e limpam o texto de edicao", () => {
        assert.equal(qrUrlTextFrom("  https://example.com  "), "  https://example.com  ");
        assert.equal(qrUrlTextFrom(undefined), "");
        assert.equal(qrUrlTextFrom("a".repeat(QR_URL_MAX_LENGTH + 10)).length, QR_URL_MAX_LENGTH);

        assert.equal(qrLabelFrom("  Ouvir  "), "Ouvir");
        assert.equal(qrLabelFrom(null), "");
        assert.equal(qrLabelFrom("x".repeat(QR_LABEL_MAX_LENGTH + 5)).length, QR_LABEL_MAX_LENGTH);
});

test("nextQrBlockId pula ids ocupados", () => {
        assert.equal(nextQrBlockId([]), "qr-1");
        assert.equal(nextQrBlockId([bloco({ id: "qr-1" }), bloco({ id: "qr-2" })]), "qr-3");
        assert.equal(
                nextQrBlockId([bloco({ id: "qr-1" }), bloco({ id: "qr-2" }), bloco({ id: "qr-3" })]),
                "qr-4"
        );
});

test("createQrBlock nasce com os padroes e placeQrBlock cabe na area", () => {
        const novo = createQrBlock("qr-9");

        assert.equal(novo.url, "");
        assert.equal(novo.label, "");
        assert.equal(novo.width, DEFAULT_QR_BLOCK_WIDTH);
        assert.equal(novo.height, DEFAULT_QR_BLOCK_HEIGHT);
        assert.equal(novo.locked, false);

        const pequeno = placeQrBlock(novo, { width: 80, height: 90, inset: 5 });

        assert.ok(pequeno.width <= 80);
        assert.ok(pequeno.height <= 90);
        assert.ok(pequeno.x >= 5);
        assert.ok(pequeno.y >= 5);
});

test("addQrBlock empilha varios blocos e sobe a camada", () => {
        let blocos = addQrBlock([], { width: 300, height: 500 }, 0);
        blocos = addQrBlock(blocos, { width: 300, height: 500 }, 0);

        assert.equal(blocos.length, 2);
        assert.equal(blocos[0].id, "qr-1");
        assert.equal(blocos[1].id, "qr-2");
        assert.ok(blocos[1].z > blocos[0].z);
});

test("updateQrBlock ignora id inexistente e preserva a URL crua", () => {
        const original = bloco({ url: "  https://example.com/poema  " });
        const semAlvo = updateQrBlock([original], "qr-outro", { label: "Novo" });

        assert.deepEqual(semAlvo, [original]);

        const atualizado = updateQrBlock([original], "qr-1", {
                url: "  https://example.com/outro  ",
                x: Number.NaN,
                width: 0,
        });

        assert.equal(atualizado[0].url, "  https://example.com/outro  ");
        assert.equal(atualizado[0].x, original.x);
        assert.equal(atualizado[0].width, 1);
});

test("removeQrBlock, moveQrBlockLayer e toggleQrBlockLock alteram so o alvo", () => {
        const a = bloco({ id: "qr-1", z: 0 });
        const b = bloco({ id: "qr-2", z: 1 });
        const c = bloco({ id: "qr-3", z: 2 });

        const semB = removeQrBlock([a, b, c], "qr-2");

        assert.deepEqual(semB.map((item) => item.id), ["qr-1", "qr-3"]);

        const frente = moveQrBlockLayer([a, b, c], "qr-1", "front");
        const tras = moveQrBlockLayer([a, b, c], "qr-3", "back");

        assert.equal(frente.find((item) => item.id === "qr-1").z, 1);
        assert.equal(frente.find((item) => item.id === "qr-2").z, 0);
        assert.equal(tras.find((item) => item.id === "qr-3").z, 1);
        assert.equal(tras.find((item) => item.id === "qr-2").z, 2);

        assert.deepEqual(moveQrBlockLayer([a, b, c], "qr-1", "back"), [a, b, c]);
        assert.deepEqual(moveQrBlockLayer([a, b, c], "qr-3", "front"), [a, b, c]);
        assert.deepEqual(moveQrBlockLayer([a, b, c], "sumiu", "front"), [a, b, c]);

        const travado = toggleQrBlockLock([a, b], "qr-2");

        assert.equal(travado[0].locked, false);
        assert.equal(travado[1].locked, true);
});

test("qrBlocksFrom ignora entrada que nao e lista ou nao e objeto", () => {
        assert.deepEqual(qrBlocksFrom(null), []);
        assert.deepEqual(qrBlocksFrom("x"), []);
        assert.deepEqual(qrBlocksFrom([null, "x", 1]), []);
});

test("setPoemQrBlocks substitui e remove o campo quando a lista esvazia", async () => {
        const { poemPages, setPoemQrBlocks } = await import("../src/domain/index.ts");
        const draft = createDraft();
        const poema = poemPages(draft.doc)[0];
        const capa = draft.doc.pages[0];

        const comBloco = setPoemQrBlocks(draft.doc, poema.id, [bloco()]);

        assert.equal(poemPages(comBloco)[0].qrBlocks.length, 1);

        const semBloco = setPoemQrBlocks(comBloco, poema.id, []);

        assert.equal("qrBlocks" in poemPages(semBloco)[0], false);
        assert.deepEqual(setPoemQrBlocks(semBloco, capa.id, [bloco()]), semBloco);
        assert.deepEqual(setPoemQrBlocks(semBloco, "sumiu", [bloco()]), semBloco);
});

test("qrRuns nao desenha quando o retangulo nao tem area", () => {
        const matrix = qrMatrix(url);

        assert.ok(matrix);
        assert.deepEqual(qrRuns(matrix, { x: 0, y: 0, width: 0, height: 100 }), []);
        assert.deepEqual(qrRuns(matrix, { x: 0, y: 0, width: 100, height: 0 }), []);
});

function conteudoDoStream(stream) {
        try {
                return inflateSync(stream.contents).toString("latin1");
        } catch {
                return new TextDecoder().decode(stream.contents);
        }
}

function conteudoDaPagina(doc, index) {
        const ref = doc.getPage(index).node.Contents();
        const refs = ref instanceof PDFArray ? ref.asArray() : [ref];

        return refs
                .map((item) => conteudoDoStream(doc.context.lookup(item, PDFRawStream)))
                .join("\n");
}

function textosDoConteudo(conteudo) {
        return [...conteudo.matchAll(/<([0-9A-F]+)> Tj/g)].map((match) =>
                Buffer.from(match[1], "hex").toString("latin1")
        );
}

test("o PDF desenha o QR e o rotulo tambem no painel girado do minizine", async () => {
        const poemas = [1, 2, 3, 4].map((numero) => ({
                ...pagina,
                title: `Poema ${numero}`,
                body: "um verso",
                qrBlocks: [bloco({ id: `qr-${numero}`, label: `qr${numero}` })],
        }));
        const bytes = await generateZinePdf({
                coverTitle: "Capa",
                authorName: "Autora",
                titleFont: "geistMono",
                authorFont: "geistSans",
                date: "19/11/2026",
                format: "mini-zine",
                printMode: "simplex",
                poems: poemas,
        });

        const doc = await PDFDocument.load(bytes);
        const conteudo = conteudoDaPagina(doc, 0);

        assert.ok(textosDoConteudo(conteudo).includes("qr4"), "o rotulo do quarto poema saiu no PDF");
        assert.ok(
                (conteudo.match(/\bh\nf\n/g) ?? []).length > 100,
                "o QR do painel girado precisa desenhar os modulos"
        );
});

test("o PDF nao anexa link invalido nem duplica link repetido", async () => {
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
                                        bloco({ id: "qr-1", url: "" }),
                                        bloco({ id: "qr-2", url: "ftp://example.com/arquivo" }),
                                        bloco({ id: "qr-3", url, label: "Primeiro" }),
                                        bloco({ id: "qr-4", url, label: "Repetido" }),
                                ],
                        },
                ],
        });

        const pdf = await PDFDocument.load(bytes);
        const names = pdf.catalog.lookup(PDFName.of("Names"), PDFDict);
        const embedded = names.lookup(PDFName.of("EmbeddedFiles"), PDFDict);
        const anexos = embedded.lookup(PDFName.of("Names"), PDFArray);

        assert.equal(anexos.size(), 2);
        assert.equal(anexos.lookup(0).decodeText(), "link-1.url");
});

test("o atalho anexado abre a mesma URL do QR code", async () => {
        const bytes = await generateZinePdf({
                coverTitle: "Capa",
                authorName: "Autora",
                titleFont: "geistMono",
                authorFont: "geistSans",
                date: "19/11/2026",
                format: "banner-a4",
                printMode: "simplex",
                poems: [{ ...pagina, qrBlocks: [bloco({ label: "Ouvir" })] }],
        });

        const pdf = await PDFDocument.load(bytes);
        const names = pdf.catalog.lookup(PDFName.of("Names"), PDFDict);
        const embedded = names.lookup(PDFName.of("EmbeddedFiles"), PDFDict);
        const anexos = embedded.lookup(PDFName.of("Names"), PDFArray);
        const filespec = pdf.context.lookup(anexos.get(1), PDFDict);
        const ef = filespec.lookup(PDFName.of("EF"), PDFDict);
        const stream = pdf.context.lookup(ef.get(PDFName.of("F")), PDFRawStream);
        const texto = conteudoDoStream(stream);

        assert.equal(filespec.lookup(PDFName.of("Desc")).decodeText(), "Ouvir");
        assert.match(texto, /\[InternetShortcut\]/);
        assert.match(texto, new RegExp(`URL=${url.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`));
});
