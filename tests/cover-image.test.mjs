import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { PDFDocument, StandardFonts } from "pdf-lib";

const { layoutCoverPanel, layoutPanelElements } = await import("../src/lib/pdf/panel.ts");
const { coverImageRect } = await import("../src/lib/pdf/image-layout.ts");
const { generateZinePdf } = await import("../src/lib/pdf/zine.ts");
const { putImage, resetImageStore } = await import("../src/lib/image-store.ts");
const { COVER_IMAGE_OVERLAY_OPACITY } = await import("../src/lib/pdf/layout.ts");

const raiz = fileURLToPath(new URL("..", import.meta.url));

function ler(rel) {
        return readFileSync(join(raiz, rel), "utf8");
}

const pngBytes = readFileSync(join(raiz, "src/assets/logo_transparente.png"));

const imagem = (extra = {}) => ({
        assetId: "capa",
        naturalWidth: 400,
        naturalHeight: 200,
        scale: 1,
        offsetX: 0,
        offsetY: 0,
        alt: "",
        ...extra,
});

const doc = await PDFDocument.create();
const regular = await doc.embedFont(StandardFonts.Helvetica);
const fonts = { title: regular, subtitle: regular, date: regular, body: regular };
const capa = { title: "Título", subtitle: "Autora", date: "19/11/2026", body: "" };

test("sem imagem a capa mantem exatamente o layout de antes", () => {
        const antes = layoutPanelElements(capa, fonts, 600, 300, 0, null, false)[0];
        const depois = layoutCoverPanel(capa, fonts, 600, 300, 0, null);

        assert.deepEqual(depois, antes);
});

test("a imagem de capa cobre o painel inteiro e fica atras do texto", () => {
        const layout = layoutCoverPanel(capa, fonts, 600, 300, 12, imagem());
        const elemento = layout.elements.find((item) => item.type === "image");

        assert.ok(elemento);
        assert.equal(elemento.fullBleed, true);
        assert.deepEqual(elemento.clip, { x: 0, y: 0, width: 300, height: 600 });

        const textos = layout.elements.filter((item) => item.type === "text");

        assert.ok(textos.length > 0);
        assert.ok(textos.every((item) => item.z > elemento.z));
});

test("o veu da capa deixa o texto legivel sobre foto clara ou escura", () => {
        const layout = layoutCoverPanel(capa, fonts, 600, 300, 0, imagem());

        assert.ok(layout.overlay);
        assert.equal(layout.overlay.color, 1);
        assert.equal(layout.overlay.opacity, COVER_IMAGE_OVERLAY_OPACITY);
        assert.ok(layout.overlay.opacity >= 0.5 && layout.overlay.opacity <= 0.9);
});

test("a imagem de capa preenche a caixa sem esticar", () => {
        const rect = coverImageRect(imagem(), { width: 300, height: 600 });

        assert.ok(rect.width >= 300);
        assert.ok(rect.height >= 600);
        assert.ok(Math.abs(rect.width / rect.height - 2) < 1e-9);
});

test("sem tamanho natural a capa nao tenta desenhar imagem", () => {
        assert.equal(coverImageRect(imagem({ naturalWidth: 0 }), { width: 300, height: 600 }), null);
});

function temImagem(pdf) {
        return pdf.context
                .enumerateIndirectObjects()
                .some(([, objeto]) => objeto.toString().includes("/Subtype /Image"));
}

const cenarioBase = {
        coverTitle: "Capa",
        authorName: "Autora",
        titleFont: "geistMono",
        authorFont: "geistSans",
        date: "19/11/2026",
        format: "banner-a4",
        printMode: "simplex",
        poems: [],
};

test("o PDF embute a imagem de capa e a ignora quando nao existe", async () => {
        resetImageStore();
        const bytes = new Uint8Array(pngBytes);
        const assetId = putImage(bytes, "image/png");

        const comImagem = await generateZinePdf({
                ...cenarioBase,
                coverImage: imagem({ assetId }),
                images: new Map([[assetId, bytes]]),
        });
        const semImagem = await generateZinePdf({ ...cenarioBase, coverImage: null });

        assert.equal(temImagem(await PDFDocument.load(semImagem)), false);
        assert.equal(temImagem(await PDFDocument.load(comImagem)), true);
});

test("a capa pede a descricao da imagem e a usa no preview", () => {
        const cadastro = ler("src/components/ZineWizard/steps/CoverStep.tsx");
        const cartao = ler("src/components/CoverCard/index.tsx");

        assert.match(cadastro, /id="cover-image-description"/);
        assert.match(cadastro, /onImageDescriptionChange/);
        assert.match(cadastro, /imageAlt=\{image\?\.alt \?\? null\}/);
        assert.match(cartao, /imageAlt\?: string \| null/);
        assert.match(cartao, /aria-label=\{imageAlt\?\.trim\(\) \|\| undefined\}/);
});

test("o seletor de imagem e um input de arquivo visivel, nao um texto escondido", () => {
        const cadastro = ler("src/components/ZineWizard/steps/CoverStep.tsx");
        const cartao = ler("src/components/PoemCard/index.tsx");

        // O `<label>` como link e o `sr-only` escondiam o unico controle de
        // upload atras de um texto solto; o campo agora aparece como input.
        for (const fonte of [cadastro, cartao]) {
                assert.doesNotMatch(fonte, /"Adicionar imagem"/);

                // O `sr-only` continua valendo para os labels de acessibilidade
                // dos outros campos; o que nao pode e esconder o input de arquivo.
                const inicio = fonte.indexOf('type="file"');
                const tag = fonte.slice(inicio, fonte.indexOf("/>", inicio));

                assert.ok(inicio > -1);
                assert.match(tag, /file:bg-/);
                assert.doesNotMatch(tag, /sr-only/);
        }

        assert.match(cadastro, /aria-label="Imagem de fundo da capa"/);
        assert.match(cartao, /aria-label=\{`Imagem da página \$\{position\}`\}/);
});

test("o cadastro oferece a imagem de capa e a capa desenha o texto sobre o veu", () => {
        const cadastro = ler("src/components/ZineWizard/steps/CoverStep.tsx");
        const cartao = ler("src/components/CoverCard/index.tsx");

        assert.match(cadastro, /id="cover-image"/);
        assert.match(cadastro, /accept="image\/png,image\/jpeg"/);
        assert.match(cadastro, /<CoverCard/);
        assert.match(cartao, /bg-cover/);
        assert.match(cartao, /bg-white\/70/);
        assert.match(cartao, /text-zinc-900/);
});
