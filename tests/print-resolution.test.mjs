import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("..", import.meta.url));

const { PRINT_DPI_TARGET } = await import("../src/lib/pdf/layout.ts");
const { imageBoxFor } = await import("../src/lib/pdf/image-layout.ts");
const {
        coverPrintResolution,
        imageDpi,
        poemPrintResolution,
        printResolutionFor,
} = await import("../src/lib/pdf/print-resolution.ts");

const PAINEL = { width: 455, height: 702 };

function imagem(naturalWidth, naturalHeight, extra = {}) {
        return {
                assetId: "imagem-de-teste",
                naturalWidth,
                naturalHeight,
                scale: 1,
                offsetX: 0,
                offsetY: 0,
                ...extra,
        };
}

function retangulo(width, height) {
        return { x: 0, y: 0, width, height };
}

test("o limiar de impressao e 300 dpi", () => {
        assert.equal(PRINT_DPI_TARGET, 300);
});

test("exatamente 300 dpi nao dispara o aviso", () => {
        const dpi = imageDpi(imagem(300, 300), retangulo(72, 72));

        assert.equal(dpi, 300);
        assert.equal(printResolutionFor(imagem(300, 300), retangulo(72, 72)).abaixoDoAlvo, false);
});

test("um dpi abaixo do limiar dispara o aviso", () => {
        const resolucao = printResolutionFor(imagem(299, 299), retangulo(72, 72));

        assert.equal(resolucao.dpi, 299);
        assert.equal(resolucao.abaixoDoAlvo, true);
});

test("imagem pequena ampliada na capa fica com poucos dpi", () => {
        const resolucao = coverPrintResolution(imagem(40, 40), PAINEL);

        assert.ok(resolucao.abaixoDoAlvo);
        assert.ok(resolucao.dpi < 5, `40x40 na capa deveria dar ~4 dpi, deu ${resolucao.dpi}`);
});

test("imagem grande na capa nao dispara o aviso", () => {
        const resolucao = coverPrintResolution(imagem(2400, 3400), PAINEL);

        assert.equal(resolucao.abaixoDoAlvo, false);
        assert.ok(resolucao.dpi > PRINT_DPI_TARGET);
});

test("imagem grande na faixa da poesia nao dispara o aviso", () => {
        const resolucao = poemPrintResolution(imagem(2400, 3400), PAINEL);

        assert.equal(resolucao.abaixoDoAlvo, false);
        assert.ok(resolucao.dpi > PRINT_DPI_TARGET);
});

test("a margem de seguranca encolhe a caixa da poesia", () => {
        const semMargem = imageBoxFor(PAINEL.width, PAINEL.height, 0, false);
        const comMargem = imageBoxFor(PAINEL.width, PAINEL.height, 28, false);

        assert.equal(semMargem.width, 455);
        assert.ok(Math.abs(semMargem.height - 280.8) < 0.001);
        assert.equal(comMargem.width, 399);
        assert.ok(Math.abs(comMargem.height - 258.4) < 0.001);
});

test("o rodape da poesia encolhe a faixa antes da imagem", () => {
        const semRodape = imageBoxFor(PAINEL.width, PAINEL.height, 0, false);
        const comRodape = imageBoxFor(PAINEL.width, PAINEL.height, 0, true);

        assert.ok(comRodape.height < semRodape.height);
        assert.ok(Math.abs(comRodape.height - 270.4) < 0.001);
});

test("um retangulo deformado usa o menor lado", () => {
        const dpi = imageDpi(imagem(300, 150), retangulo(100, 100));

        assert.equal(dpi, 108);
});

test("imagem sem tamanho natural nao tem resolucao", () => {
        assert.equal(imageDpi(imagem(0, 0), retangulo(100, 100)), null);
        assert.equal(printResolutionFor(imagem(0, 0), retangulo(100, 100)), null);
});

test("retangulo degenerado nao tem resolucao", () => {
        assert.equal(imageDpi(imagem(300, 300), retangulo(0, 100)), null);
        assert.equal(imageDpi(imagem(300, 300), retangulo(-10, 100)), null);
        assert.equal(imageDpi(imagem(300, 300), null), null);
});

test("a capa e a poesia usam a mesma imagem em caixas diferentes", () => {
        const capa = coverPrintResolution(imagem(1000, 1000), PAINEL);
        const poesia = poemPrintResolution(imagem(1000, 1000), PAINEL);

        assert.ok(capa.dpi < poesia.dpi, "a capa cobre mais papel e por isso tem menos dpi");
});

test("a capa mostra o aviso e usa a resolucao da capa", () => {
        const capa = readFileSync(join(raiz, "src/components/ZineWizard/steps/CoverStep.tsx"), "utf8");
        assert.match(capa, /import AvisoDeResolucao from "@\/components\/AvisoDeResolucao"/);
        assert.match(capa, /const resolucao = image \? coverPrintResolution\(image, painel\) : null/);
        assert.match(capa, /<AvisoDeResolucao resolution=\{resolucao\} \/>/);
});

test("a poesia mostra o aviso e ignora imagem com blocos posicionados", () => {
        const poesia = readFileSync(join(raiz, "src/components/PoemCard/index.tsx"), "utf8");
        assert.match(poesia, /const resolucao = image && blocks\.length === 0/);
        assert.match(poesia, /poemPrintResolution\(image, painel, safetyMargin, pageNumbers\)/);
        assert.match(poesia, /<AvisoDeResolucao resolution=\{resolucao\} \/>/);
});

test("o aviso informa o dpi e o limiar de 300", () => {
        const aviso = readFileSync(join(raiz, "src/components/AvisoDeResolucao/index.tsx"), "utf8");
        assert.match(aviso, /role="status"/);
        assert.match(aviso, /Math\.floor\(resolution\.dpi\)/);
        assert.match(aviso, /Abaixo de 300 dpi/);
});
