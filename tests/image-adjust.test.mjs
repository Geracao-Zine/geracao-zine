import { test } from "node:test";
import assert from "node:assert/strict";

const {
        centralizePatch,
        fillImagePatch,
        geometryPatch,
        imageFillScale,
        imageRectFor,
        isFreeAspect,
        panPatch,
        resetImagePatch,
        scaleForDrag,
        snapScale,
        snapStretch,
        stretchForDrag,
        visibleCropRect,
} = await import("../src/lib/image-adjust.ts");
const { imageRect } = await import("../src/lib/pdf/image-layout.ts");
const { pageImageFrom } = await import("../src/domain/image.ts");

const imagem = (extra = {}) => ({
        assetId: "img-1",
        naturalWidth: 400,
        naturalHeight: 200,
        scale: 1,
        offsetX: 0,
        offsetY: 0,
        alt: "",
        ...extra,
});

const caixa = (width = 200, height = 200) => ({ width, height });

test("100% do painel e a escala que cobre a caixa inteira", () => {
        assert.equal(imageFillScale(imagem(), caixa()), 2);
        assert.equal(imageFillScale(imagem({ naturalWidth: 200, naturalHeight: 200 }), caixa()), 1);
});

test("a imagem menor que a caixa fica centrada ao diminuir", () => {
        const rect = imageRect(imagem({ scale: 0.5 }), caixa());

        assert.equal(rect.width, 100);
        assert.equal(rect.height, 50);
        assert.equal(rect.x, 50);
        assert.equal(rect.y, 75);
});

test("o modo livre aplica deformacao por eixo", () => {
        const rect = imageRect(imagem({ stretchX: 1.5, stretchY: 0.5 }), caixa());

        assert.equal(rect.width, 300);
        assert.equal(rect.height, 50);
        assert.notEqual(rect.width / rect.height, 2);
});

test("arrastar a alca lateral muda a escala uniformemente", () => {
        const escala = scaleForDrag("e", { x: 200, y: 100 }, { x: 250, y: 100 }, caixa(), 1);

        assert.equal(escala, 1.5);
});

test("arrastar uma alca na direcao tangente nao muda a escala", () => {
        const escala = scaleForDrag("n", { x: 100, y: 0 }, { x: 150, y: 0 }, caixa(), 1);

        assert.equal(escala, 1);
});

test("qualquer alca mantem a razao de aspecto no modo travado", () => {
        const box = caixa();
        const base = imagem();
        const alcas = [
                ["nw", { x: 0, y: 0 }, { x: -50, y: -50 }],
                ["n", { x: 100, y: 0 }, { x: 100, y: -50 }],
                ["ne", { x: 200, y: 0 }, { x: 250, y: -50 }],
                ["e", { x: 200, y: 100 }, { x: 250, y: 100 }],
                ["se", { x: 200, y: 200 }, { x: 250, y: 250 }],
                ["s", { x: 100, y: 200 }, { x: 100, y: 250 }],
                ["sw", { x: 0, y: 200 }, { x: -50, y: 250 }],
                ["w", { x: 0, y: 100 }, { x: -50, y: 100 }],
        ];

        for (const [handle, inicio, fim] of alcas) {
                const scale = scaleForDrag(handle, inicio, fim, box, 1);
                const patch = geometryPatch(base, box, "fit", {
                        scale,
                        stretchX: 1,
                        stretchY: 1,
                        freeAspect: false,
                });
                const rect = imageRect({ ...base, ...patch }, box);

                assert.ok(
                        Math.abs(rect.width / rect.height - 2) < 1e-9,
                        `${handle} deformou a imagem`
                );
        }
});

test("a escala do arraste respeita o piso e o teto", () => {
        assert.equal(scaleForDrag("e", { x: 200, y: 100 }, { x: 0, y: 100 }, caixa(), 1), 0.2);
        assert.equal(scaleForDrag("e", { x: 200, y: 100 }, { x: 20000, y: 100 }, caixa(), 1), 8);
});

test("o encaixe magnetico pega o tamanho que cabe e o painel inteiro", () => {
        assert.equal(snapScale(1.01, imagem(), caixa()), 1);
        assert.equal(snapScale(1.98, imagem(), caixa()), 2);
        assert.equal(snapScale(1.5, imagem(), caixa()), 1.5);
});

test("voltar a proporcao encaixa a deformacao em 1", () => {
        assert.equal(snapStretch(1.02), 1);
        assert.equal(snapStretch(1.2), 1.2);
});

test("a alca lateral estica so o eixo que ela toca", () => {
        const resultado = stretchForDrag(
                "e",
                { x: 200, y: 100 },
                { x: 300, y: 100 },
                caixa(),
                1,
                1
        );

        assert.equal(resultado.stretchX, 2);
        assert.equal(resultado.stretchY, 1);
});

test("a alca de canto estica os dois eixos", () => {
        const resultado = stretchForDrag(
                "se",
                { x: 200, y: 200 },
                { x: 300, y: 100 },
                caixa(),
                1,
                1
        );

        assert.equal(resultado.stretchX, 2);
        assert.equal(resultado.stretchY, 0.2);
});

test("mudar a escala mantem o centro da imagem no lugar", () => {
        const base = imagem({ scale: 2, offsetX: 0.5 });
        const patch = geometryPatch(base, caixa(), "fit", { scale: 3 });
        const antes = imageRect(base, caixa());
        const depois = imageRect({ ...base, ...patch }, caixa());

        assert.equal(antes.x + antes.width / 2, depois.x + depois.width / 2);
        assert.equal(antes.y + antes.height / 2, depois.y + depois.height / 2);
});

test("resetar volta ao encaixe sem deformacao", () => {
        assert.deepEqual(resetImagePatch(), {
                scale: 1,
                offsetX: 0,
                offsetY: 0,
                stretchX: 1,
                stretchY: 1,
                freeAspect: false,
        });
});

test("o botao de painel inteiro mantem a proporcao", () => {
        const patch = fillImagePatch(imagem({ offsetX: 0.4 }), caixa());

        assert.equal(patch.scale, 2);
        assert.equal(patch.stretchX, 1);
        assert.equal(patch.stretchY, 1);
        assert.equal(patch.freeAspect, false);
});

test("a capa usa o modo cover e ja nasce cobrindo o painel", () => {
        const rect = imageRectFor(imagem(), caixa(200, 400), "cover");

        assert.ok(rect);
        assert.ok(rect.width >= 200);
        assert.ok(rect.height >= 400);
});

test("modo livre e detectado pela deformacao mesmo sem a flag", () => {
        assert.equal(isFreeAspect(imagem()), false);
        assert.equal(isFreeAspect(imagem({ stretchX: 1.1 })), true);
        assert.equal(isFreeAspect(imagem({ freeAspect: true })), true);
});

test("mover o enquadramento nao altera a escala", () => {
        const base = imagem({ scale: 2 });
        const patch = panPatch(base, caixa(), "fit", { offsetX: 0, offsetY: 0 }, { x: 50, y: 30 });

        assert.deepEqual(patch, { offsetX: 0.25, offsetY: 0 });
        assert.equal({ ...base, ...patch }.scale, 2);
});

test("o deslocamento para nas bordas da moldura", () => {
        const base = imagem({ scale: 2 });
        const direita = panPatch(base, caixa(), "fit", { offsetX: 0, offsetY: 0 }, { x: 10000, y: 0 });
        const esquerda = panPatch(base, caixa(), "fit", { offsetX: 0, offsetY: 0 }, { x: -10000, y: 0 });

        assert.equal(direita.offsetX, 0.5);
        assert.equal(esquerda.offsetX, -0.5);
});

test("sem sobra de imagem nao ha o que mover", () => {
        const patch = panPatch(imagem(), caixa(), "fit", { offsetX: 0, offsetY: 0 }, { x: 50, y: 50 });

        assert.deepEqual(patch, { offsetX: 0, offsetY: 0 });
});

test("o retangulo de recorte acompanha o deslocamento", () => {
        const centrada = visibleCropRect(imagem({ scale: 2 }), caixa());
        const deslocada = visibleCropRect(imagem({ scale: 2, offsetX: 0.5 }), caixa());

        assert.deepEqual(centrada, { x: 0.25, y: 0, width: 0.5, height: 1 });
        assert.deepEqual(deslocada, { x: 0, y: 0, width: 0.5, height: 1 });
});

test("centralizar devolve o recorte original sem mexer na escala", () => {
        const base = imagem({ scale: 2, offsetX: 0.5 });
        const centralizada = { ...base, ...centralizePatch() };

        assert.equal(centralizada.scale, 2);
        assert.deepEqual(visibleCropRect(centralizada, caixa()), {
                x: 0.25,
                y: 0,
                width: 0.5,
                height: 1,
        });
});

test("o recorte sobrevive a ida e volta por JSON", () => {
        const original = imagem({ scale: 2, offsetX: 0.25, offsetY: 0.1 });
        const antes = visibleCropRect(original, caixa());
        const depois = visibleCropRect(pageImageFrom(JSON.parse(JSON.stringify(original))), caixa());

        assert.deepEqual(depois, antes);
});

test("offset absurdo nao abre faixa branca na moldura", () => {
        const limitado = imageRect(imagem({ scale: 2, offsetX: 5 }), caixa());
        const naBorda = imageRect(imagem({ scale: 2, offsetX: 0.5 }), caixa());

        assert.deepEqual(limitado, naBorda);
        assert.ok(limitado.x <= 0);
        assert.ok(limitado.x + limitado.width >= 200);
});

test("rascunho antigo continua com os mesmos campos", () => {
        assert.deepEqual(Object.keys(pageImageFrom(imagem())), [
                "assetId",
                "naturalWidth",
                "naturalHeight",
                "scale",
                "offsetX",
                "offsetY",
                "alt",
        ]);
});

test("o modo livre sobrevive a normalizacao com limites", () => {
        const livre = pageImageFrom(imagem({ stretchX: 100, stretchY: 0.01, offsetX: 4 }));

        assert.equal(livre.stretchX, 5);
        assert.equal(livre.stretchY, 0.2);
        assert.equal(livre.offsetX, 0.5);
        assert.equal(livre.freeAspect, true);
});
