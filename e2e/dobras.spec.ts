import { expect, test } from "@playwright/test";
import type { Page, TestInfo } from "@playwright/test";
import { readFileSync } from "node:fs";
import zlib from "node:zlib";
import { PDFArray, PDFDocument } from "pdf-lib";

const DRAFT_KEY = "geracao-zine:draft";

type RascunhoOverrides = Record<string, unknown>;

function rascunho(overrides: RascunhoOverrides = {}): string {
        return JSON.stringify({
                version: 3,
                layoutVersion: 1,
                step: "print",
                cover: {
                        title: "Zine de dobra",
                        author: "Steve",
                        titleFont: "geistSans",
                        authorFont: "geistMono",
                        date: "",
                },
                doc: {
                        pages: [
                                { id: "cover", kind: "cover" },
                                {
                                        id: "page-1",
                                        kind: "poem",
                                        title: "",
                                        subtitle: "",
                                        date: "",
                                        body: "Um verso curto para conferir a dobra.",
                                },
                        ],
                        sequence: 1,
                },
                format: "banner-a4",
                printMode: "simplex",
                marks: true,
                safetyMargin: 5,
                foldGuide: true,
                pageNumbers: false,
                background: "#ffffff",
                imageDescriptions: {},
                images: {},
                ...overrides,
        });
}

async function abrirImpressao(
        page: Page,
        overrides: RascunhoOverrides = {}
): Promise<void> {
        await page.addInitScript(
                ([chave, valor]) => {
                        if (!sessionStorage.getItem("__dobras_seed")) {
                                localStorage.setItem(chave, valor);
                                sessionStorage.setItem("__dobras_seed", "1");
                        }
                },
                [DRAFT_KEY, rascunho(overrides)]
        );
        await page.goto("/Editor?etapa=print");
        await expect(page.getByRole("heading", { name: "Escolha a dobra" })).toBeVisible();
        await expect(page.getByTestId("baixar-pdf")).toBeEnabled();
}

async function baixarPdf(
        page: Page,
        testInfo: TestInfo,
        nome: string
): Promise<string> {
        const espera = page.waitForEvent("download");

        await page.getByTestId("baixar-pdf").click();

        const download = await espera;
        const caminho = testInfo.outputPath(nome);

        await download.saveAs(caminho);

        return caminho;
}

async function lerPdf(caminho: string): Promise<PDFDocument> {
        return PDFDocument.load(readFileSync(caminho));
}

async function conteudoDaPrimeiraPagina(caminho: string): Promise<string> {
        const documento = await lerPdf(caminho);
        const pagina = documento.getPages()[0];
        const contents = pagina.node.Contents();
        const referencia = contents instanceof PDFArray ? contents.get(0) : contents;
        const fluxo = documento.context.lookup(referencia) as unknown as {
                getContents(): Uint8Array;
        };

        return zlib.inflateSync(Buffer.from(fluxo.getContents())).toString("latin1");
}

type DiagramaEsperado = {
        id: string;
        linhas: number;
        tracejadas: number;
        numeros: string[];
};

const CATALOGO: DiagramaEsperado[] = [
        { id: "banner-a4", linhas: 0, tracejadas: 0, numeros: ["1"] },
        { id: "duas-colunas-vertical", linhas: 1, tracejadas: 1, numeros: ["1", "2"] },
        { id: "duas-colunas-horizontal", linhas: 1, tracejadas: 1, numeros: ["1", "2"] },
        { id: "quatro-retangulos", linhas: 2, tracejadas: 2, numeros: ["1", "2", "3", "4"] },
        { id: "mini-zine", linhas: 5, tracejadas: 4, numeros: ["8", "1", "2", "3", "4", "5", "6", "7"] },
        { id: "saddle-stitch", linhas: 1, tracejadas: 1, numeros: ["2", "1"] },
        { id: "trifold", linhas: 2, tracejadas: 2, numeros: ["1", "6", "3"] },
        { id: "z-fold", linhas: 2, tracejadas: 2, numeros: ["1", "3", "5", "2", "4", "6"] },
        { id: "accordion", linhas: 3, tracejadas: 3, numeros: ["1", "3", "5", "7", "2", "4", "6", "8"] },
        { id: "gatefold", linhas: 3, tracejadas: 1, numeros: ["8", "7", "6", "1"] },
        { id: "folio-unico", linhas: 0, tracejadas: 0, numeros: ["1", "2"] },
        { id: "mini-zine-16", linhas: 7, tracejadas: 6, numeros: ["1", "4", "13", "16"] },
];

test("cada dobra do catálogo desenha o diagrama e a ordem de leitura", async ({ page }) => {
        await abrirImpressao(page);

        for (const dobra of CATALOGO) {
                const botao = page.getByTestId(`formato-${dobra.id}`);
                const diagrama = botao.getByTestId(`diagrama-${dobra.id}`);

                await expect(botao).toBeVisible();
                await expect(diagrama.locator("svg")).toBeVisible();
                await expect(diagrama.locator("line")).toHaveCount(dobra.linhas);
                await expect(diagrama.locator("line[stroke-dasharray]")).toHaveCount(
                        dobra.tracejadas
                );
                await expect(diagrama.locator("text")).toHaveText(dobra.numeros);
        }
});

test("gatefold dobra nas portas e minizine corta no centro", async ({ page }) => {
        await abrirImpressao(page);

        const gatefold = await page
                .getByTestId("diagrama-gatefold")
                .locator("line")
                .evaluateAll((linhas) =>
                        linhas.map((linha) => ({
                                x1: linha.getAttribute("x1"),
                                tracejada: linha.getAttribute("stroke-dasharray") !== null,
                        }))
                );

        expect(gatefold).toEqual([
                { x1: "32", tracejada: false },
                { x1: "88", tracejada: false },
                { x1: "60", tracejada: true },
        ]);

        const minizine = await page
                .getByTestId("diagrama-mini-zine")
                .locator("line")
                .evaluateAll((linhas) =>
                        linhas.map((linha) => ({
                                x1: linha.getAttribute("x1"),
                                tracejada: linha.getAttribute("stroke-dasharray") !== null,
                        }))
                );

        expect(minizine.filter((linha) => linha.tracejada)).toHaveLength(4);
        expect(minizine.filter((linha) => !linha.tracejada)).toEqual([
                { x1: "60", tracejada: false },
        ]);
});

test("escolher uma dobra trava o modo de impressão coerente", async ({ page }) => {
        await abrirImpressao(page);

        const trifold = page.getByTestId("formato-trifold");

        await trifold.click();

        await expect(trifold).toHaveAttribute("aria-pressed", "true");
        await expect(page.getByTestId("modo-simplex")).toBeDisabled();
        await expect(page.getByTestId("modo-duplex")).toBeDisabled();
        await expect(page.getByTestId("modo-duplex")).toHaveAttribute("aria-pressed", "true");
        await expect(
                page.getByText("Esta dobra usa frente e verso da folha. O PDF já sai assim.")
        ).toBeVisible();

        await page.getByTestId("formato-mini-zine").click();

        await expect(page.getByTestId("modo-simplex")).toBeDisabled();
        await expect(page.getByTestId("modo-simplex")).toHaveAttribute("aria-pressed", "true");
        await expect(
                page.getByText("Esta dobra usa só a frente da folha. O PDF já sai assim.")
        ).toBeVisible();
});

test("dobra, marcas e margem sobrevivem ao recarregar", async ({ page }) => {
        await abrirImpressao(page);

        await page.getByTestId("formato-gatefold").click();
        await page.getByTestId("marcas-dobra").uncheck();
        await page.getByTestId("instrucoes-dobra").uncheck();
        await page.getByTestId("margem-seguranca").selectOption("8");
        await page.getByTestId("numerar-paginas").check();

        await expect
                .poll(() => page.evaluate((chave) => localStorage.getItem(chave), DRAFT_KEY))
                .toContain('"format":"gatefold"');

        await page.reload();
        await expect(page.getByRole("heading", { name: "Escolha a dobra" })).toBeVisible();

        await expect(page.getByTestId("formato-gatefold")).toHaveAttribute("aria-pressed", "true");
        await expect(page.getByTestId("marcas-dobra")).not.toBeChecked();
        await expect(page.getByTestId("instrucoes-dobra")).not.toBeChecked();
        await expect(page.getByTestId("margem-seguranca")).toHaveValue("8");
        await expect(page.getByTestId("numerar-paginas")).toBeChecked();
});

test("tríptico baixa PDF paisagem com a folha de instruções no fim", async ({
        page,
}, testInfo) => {
        await abrirImpressao(page, { format: "trifold", foldGuide: true });

        const caminho = await baixarPdf(page, testInfo, "trifold.pdf");
        const documento = await lerPdf(caminho);

        expect(documento.getPageCount()).toBe(3);

        const [frente, verso, instrucoes] = documento.getPages();

        expect(Math.round(frente.getWidth())).toBe(842);
        expect(Math.round(frente.getHeight())).toBe(595);
        expect(Math.round(verso.getWidth())).toBe(842);
        expect(Math.round(verso.getHeight())).toBe(595);
        expect(Math.round(instrucoes.getWidth())).toBe(595);
        expect(Math.round(instrucoes.getHeight())).toBe(842);
});

test("livrinho de 16 páginas sai em A4 retrato", async ({ page }, testInfo) => {
        await abrirImpressao(page, { format: "mini-zine-16", foldGuide: true });

        const caminho = await baixarPdf(page, testInfo, "minizine-16.pdf");
        const documento = await lerPdf(caminho);

        expect(documento.getPageCount()).toBe(2);
        expect(Math.round(documento.getPage(0).getWidth())).toBe(595);
        expect(Math.round(documento.getPage(0).getHeight())).toBe(842);
        expect(Math.round(documento.getPage(1).getWidth())).toBe(595);
        expect(Math.round(documento.getPage(1).getHeight())).toBe(842);
});

test("a folha de instruções é opcional no PDF do minizine", async ({ page }, testInfo) => {
        await abrirImpressao(page, { format: "mini-zine", foldGuide: true });

        let caminho = await baixarPdf(page, testInfo, "minizine-com-guia.pdf");
        let documento = await lerPdf(caminho);

        expect(documento.getPageCount()).toBe(2);
        expect(Math.round(documento.getPage(0).getWidth())).toBe(842);
        expect(Math.round(documento.getPage(0).getHeight())).toBe(595);

        await page.getByTestId("instrucoes-dobra").uncheck();
        await expect(page.getByTestId("instrucoes-dobra")).not.toBeChecked();

        caminho = await baixarPdf(page, testInfo, "minizine-sem-guia.pdf");
        documento = await lerPdf(caminho);

        expect(documento.getPageCount()).toBe(1);
});

test("marcas de corte e dobra entram no PDF quando estão ligadas", async ({
        page,
}, testInfo) => {
        await abrirImpressao(page, { format: "mini-zine", foldGuide: false, marks: true });

        let caminho = await baixarPdf(page, testInfo, "minizine-com-marcas.pdf");
        let conteudo = await conteudoDaPrimeiraPagina(caminho);

        expect(conteudo).toContain("[3 3] 0 d");

        await page.getByTestId("marcas-dobra").uncheck();
        await expect(page.getByTestId("marcas-dobra")).not.toBeChecked();

        caminho = await baixarPdf(page, testInfo, "minizine-sem-marcas.pdf");
        conteudo = await conteudoDaPrimeiraPagina(caminho);

        expect(conteudo).not.toContain("[3 3] 0 d");
});
