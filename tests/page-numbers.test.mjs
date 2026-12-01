import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { PDFDocument, StandardFonts } from "pdf-lib";

const raiz = fileURLToPath(new URL("..", import.meta.url));

// O preview pede as fontes por caminho absoluto, como o navegador faria.
globalThis.fetch = async (url) => {
        const bytes = readFileSync(join(raiz, "public", url));
        return {
                ok: true,
                status: 200,
                arrayBuffer: async () =>
                        bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
        };
};

const { layoutPanelElements } = await import("../src/lib/pdf/panel.ts");
const { withPageNumber } = await import("../src/lib/pdf/page-number.ts");
const { imposePoems } = await import("../src/lib/pdf/imposition.ts");
const { orderedPanelElements } = await import("../src/lib/pdf/panel-elements.ts");
const { TEMPLATES, panelSize } = await import("../src/lib/pdf/templates.ts");
const { loadPanelFonts, layoutPreview, previewPageStarts } = await import(
        "../src/lib/preview/index.ts"
);
const {
        POEM_PAGE_NUMBER_BAND,
        POEM_PAGE_NUMBER_COLOR,
        POEM_PAGE_NUMBER_GAP,
        POEM_PAGE_NUMBER_SIZE,
} = await import("../src/lib/pdf/layout.ts");
const { createDraft, parseDraft, serializeDraft, pageNumbersFrom, DEFAULT_PAGE_NUMBERS } =
        await import("../src/domain/index.ts");

const pdfDoc = await PDFDocument.create();
const regular = await pdfDoc.embedFont(StandardFonts.Helvetica);
const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
const fonts = { title: bold, subtitle: regular, date: regular, body: regular };

const poema = { title: "Titulo", subtitle: "", date: "", body: "um verso" };
const numeros = (pagina) =>
        pagina.elements.filter(
                (element) => element.type === "text" && element.content.role === "page-number"
        );
// A imposicao entrega o contrato antigo, com  em vez de elementos.
const runsNumerados = (pagina) => pagina.runs.filter((run) => run.role === "page-number");

test("a numeracao reserva a faixa do rodape no layout", () => {
        const [semNumero] = layoutPanelElements(poema, fonts);
        const [comNumero] = layoutPanelElements(poema, fonts, undefined, undefined, 0, null, true);

        assert.equal(semNumero.pageNumbers, undefined, "sem a opcao nao ha faixa reservada");
        assert.equal(comNumero.pageNumbers, POEM_PAGE_NUMBER_BAND);
});

test("o numero entra dentro da faixa reservada, centrado na largura util", () => {
        const [layout] = layoutPanelElements(poema, fonts, undefined, undefined, 0, null, true);
        const numerado = withPageNumber(layout, 7, regular);
        const [elemento] = numeros(numerado);

        assert.equal(numerado.elements.length, layout.elements.length + 1);
        assert.equal(elemento.content.lines[0].text, "7");
        assert.equal(elemento.content.size, POEM_PAGE_NUMBER_SIZE);
        assert.equal(elemento.content.color, POEM_PAGE_NUMBER_COLOR);
        assert.equal(elemento.content.align, "center");

        const { x, y, height } = elemento.rect;
        assert.equal(y + height, layout.height, "a faixa encosta na base do painel");
        assert.equal(height, POEM_PAGE_NUMBER_BAND);
        assert.ok(
                elemento.content.lines[0].baseline <= layout.height,
                "a linha de base nao escapa do painel"
        );
        assert.ok(elemento.content.lines[0].baseline >= layout.height - POEM_PAGE_NUMBER_BAND);

        const centroDoTexto =
                elemento.content.lines[0].x +
                regular.widthOfTextAtSize("7", POEM_PAGE_NUMBER_SIZE) / 2;
        assert.ok(
                Math.abs(centroDoTexto - (x + elemento.rect.width / 2)) < 0.001,
                "o numero fica centrado na faixa"
        );
});

test("o numero respeita a margem de seguranca", () => {
        const inset = 24;
        const [layout] = layoutPanelElements(
                poema,
                fonts,
                undefined,
                undefined,
                inset,
                null,
                true
        );
        const [elemento] = numeros(withPageNumber(layout, 1, regular));

        assert.equal(elemento.rect.x, inset);
        assert.equal(elemento.rect.width, layout.width - inset * 2);
        assert.equal(elemento.rect.y + elemento.rect.height, layout.height - inset);
});

test("o numero fica travado e no topo do empilhamento", () => {
        const [layout] = layoutPanelElements(poema, fonts, undefined, undefined, 0, null, true);
        const numerado = withPageNumber(layout, 1, regular);
        const [elemento] = numeros(numerado);
        const maiorZ = Math.max(...layout.elements.map((item) => item.z));

        assert.equal(elemento.locked, true, "arrastar nao teria onde ser salvo");
        assert.ok(elemento.z > maiorZ, "o numero fica por cima do conteudo");
        assert.equal(orderedPanelElements(numerado).at(-1), elemento);
});

test("sem faixa reservada o numero nao e escrito", () => {
        const [layout] = layoutPanelElements(poema, fonts);

        assert.deepEqual(withPageNumber(layout, 3, regular), layout);
});

test("reservar a faixa muda a paginacao e o numero acompanha cada pagina", () => {
        const longo = {
                title: "",
                subtitle: "",
                date: "",
                body: Array.from({ length: 200 }, (_, i) => `verso ${i + 1}`).join("\n"),
        };
        const semNumero = layoutPanelElements(longo, fonts);
        const comNumero = layoutPanelElements(longo, fonts, undefined, undefined, 0, null, true);

        assert.ok(comNumero.length >= semNumero.length, "a faixa nunca diminui a paginacao");

        const numeradas = comNumero.map((pagina, index) =>
                withPageNumber(pagina, index + 1, regular)
        );

        numeradas.forEach((pagina, index) => {
                const [elemento] = numeros(pagina);
                assert.equal(elemento.content.lines[0].text, String(index + 1));
        });
});

test("a capa fica sem numero e a primeira poesia vira pagina 1", () => {
        const template = TEMPLATES["duas-colunas-vertical"];
        const painel = panelSize(template);
        const capa = layoutPanelElements(
                { title: "Capa", subtitle: "Steve", date: "", body: "" },
                fonts,
                painel.height,
                painel.width
        )[0];

        const faces = imposePoems(template, [poema, poema], fonts, capa, 0, true);
        const paineis = faces.flatMap((face) => face.panels).filter(Boolean);

        assert.equal(runsNumerados(paineis[0]).length, 0, "a capa nao recebe numero");

        const escritos = paineis.slice(1).map((pagina) => runsNumerados(pagina)[0].text);
        assert.deepEqual(escritos, ["1", "2"]);
});

test("sem a opcao ligada nenhum painel recebe numero", () => {
        const template = TEMPLATES["duas-colunas-vertical"];
        const faces = imposePoems(template, [poema, poema], fonts, null, 0, false);
        const paineis = faces.flatMap((face) => face.panels).filter(Boolean);

        for (const pagina of paineis) {
                assert.equal(runsNumerados(pagina).length, 0);
        }
});

test("preview e PDF reservam a mesma faixa para a mesma poesia", async () => {
        const reais = await loadPanelFonts("geistSans");
        const corpo = {
                title: "Titulo",
                subtitle: "",
                date: "",
                body: Array.from({ length: 60 }, (_, i) => `verso ${i + 1}`).join("\n"),
        };

        const preview = layoutPreview(corpo, reais, undefined, 0, null, [], [], true);
        const pdf = layoutPanelElements(corpo, reais, undefined, undefined, 0, null, true);

        assert.deepEqual(preview, pdf);
        assert.equal(preview[0].pageNumbers, POEM_PAGE_NUMBER_BAND);
});

test("o preview numera a partir da primeira pagina da poesia", async () => {
        const reais = await loadPanelFonts("geistSans");
        const corpo = {
                title: "",
                subtitle: "",
                date: "",
                body: Array.from({ length: 60 }, (_, i) => `verso ${i + 1}`).join("\n"),
        };

        const paginas = layoutPreview(corpo, reais, undefined, 0, null, [], [], true);
        const numeradas = paginas.map((pagina, index) =>
                withPageNumber(pagina, 5 + index, reais.date)
        );

        numeradas.forEach((pagina, index) => {
                const [elemento] = numeros(pagina);
                assert.equal(elemento.content.lines[0].text, String(5 + index));
        });
});

test("a contagem acumulada comeca na pagina 1 e soma as paginas de cada poesia", () => {
        assert.deepEqual(previewPageStarts([1, 3, 1]), [1, 2, 5]);
        assert.deepEqual(previewPageStarts([1]), [1]);
        assert.deepEqual(previewPageStarts([]), []);
        assert.deepEqual(previewPageStarts([2, 2], 10), [10, 12]);
});

test("a numeracao nao altera o layout de blocos posicionados", async () => {
        const { addTextBlock } = await import("../src/domain/text-block.ts");
        const comBlocos = {
                title: "",
                subtitle: "",
                date: "",
                body: "",
                blocks: addTextBlock([], "body", { width: 400, height: 500 }),
        };

        const [semNumero] = layoutPanelElements(comBlocos, fonts);
        const [comNumero] = layoutPanelElements(
                comBlocos,
                fonts,
                undefined,
                undefined,
                0,
                null,
                true
        );

        assert.deepEqual(
                comNumero.elements.map((element) => element.rect),
                semNumero.elements.map((element) => element.rect),
                "os blocos nao se movem para abrir a faixa"
        );
        assert.equal(comNumero.pageNumbers, POEM_PAGE_NUMBER_BAND);
});

test("a opcao nasce desligada e sobrevive ao rascunho", () => {
        assert.equal(DEFAULT_PAGE_NUMBERS, false);
        assert.equal(createDraft().pageNumbers, false);

        const ligado = { ...createDraft(), pageNumbers: true };
        const voltou = parseDraft(serializeDraft(ligado));

        assert.equal(voltou.pageNumbers, true);
        assert.equal(parseDraft(serializeDraft(createDraft())).pageNumbers, false);
});

test("rascunho sem a opcao ou com valor invalido cai no padrao", () => {
        assert.equal(pageNumbersFrom(undefined), DEFAULT_PAGE_NUMBERS);
        assert.equal(pageNumbersFrom("true"), DEFAULT_PAGE_NUMBERS);
        assert.equal(pageNumbersFrom(1), DEFAULT_PAGE_NUMBERS);
        assert.equal(pageNumbersFrom(null), DEFAULT_PAGE_NUMBERS);
        assert.equal(pageNumbersFrom(true), true);
        assert.equal(pageNumbersFrom(false), false);

        const semCampo = { ...createDraft() };
        delete semCampo.pageNumbers;

        assert.equal(parseDraft(JSON.stringify(semCampo)).pageNumbers, DEFAULT_PAGE_NUMBERS);
});

test("a faixa reservada e maior que o corpo do numero, para o texto nao encostar", () => {
        assert.ok(POEM_PAGE_NUMBER_BAND > POEM_PAGE_NUMBER_SIZE);
        assert.ok(POEM_PAGE_NUMBER_BAND > POEM_PAGE_NUMBER_GAP);
        assert.ok(POEM_PAGE_NUMBER_COLOR >= 0 && POEM_PAGE_NUMBER_COLOR <= 1);
});
