import assert from "node:assert/strict";
import { test } from "node:test";

const {
        DEFAULT_IMAGE_BLOCK_HEIGHT,
        DEFAULT_IMAGE_BLOCK_WIDTH,
        addImageBlock,
        createImageBlock,
        imageBlockFrom,
        imageBlocksFrom,
        moveImageBlockLayer,
        nextImageBlockId,
        placeImageBlock,
        removeImageBlock,
        toggleImageBlockLock,
        updateImageBlock,
} = await import("../src/domain/image-block.ts");

const imagem = {
        assetId: "asset-1",
        naturalWidth: 400,
        naturalHeight: 200,
        scale: 1,
        offsetX: 0,
        offsetY: 0,
        alt: "uma foto",
};

function bloco(extra = {}) {
        return { ...createImageBlock(imagem, "image-1"), ...extra };
}

test("createImageBlock nasce com os padroes e preserva a imagem", () => {
        const novo = createImageBlock(imagem, "image-9");

        assert.equal(novo.id, "image-9");
        assert.equal(novo.assetId, "asset-1");
        assert.equal(novo.width, DEFAULT_IMAGE_BLOCK_WIDTH);
        assert.equal(novo.height, DEFAULT_IMAGE_BLOCK_HEIGHT);
        assert.equal(novo.z, 0);
        assert.equal(novo.locked, false);
});

test("nextImageBlockId pula ids ocupados", () => {
        assert.equal(nextImageBlockId([]), "image-1");
        assert.equal(nextImageBlockId([bloco({ id: "image-1" }), bloco({ id: "image-2" })]), "image-3");
});

test("placeImageBlock centraliza e respeita a proporcao do arquivo", () => {
        const colocado = placeImageBlock(createImageBlock(imagem, "image-1"), {
                width: 300,
                height: 500,
        });

        assert.ok(colocado.x >= 0);
        assert.ok(colocado.y >= 0);
        assert.ok(colocado.x + colocado.width <= 300);
        assert.ok(colocado.y + colocado.height <= 500);
        assert.ok(Math.abs(colocado.width / colocado.height - 2) < 1e-9);
});

test("addImageBlock empilha e sobe a camada", () => {
        let blocos = addImageBlock([], imagem, { width: 300, height: 500 }, 0);
        blocos = addImageBlock(blocos, imagem, { width: 300, height: 500 }, 0);

        assert.equal(blocos.length, 2);
        assert.equal(blocos[0].id, "image-1");
        assert.equal(blocos[1].id, "image-2");
        assert.ok(blocos[1].z > blocos[0].z);
});

test("updateImageBlock limita tamanho, aceita z e trava sem perder a imagem", () => {
        const atualizado = updateImageBlock([bloco()], "image-1", {
                width: 0,
                height: -1,
                z: 7,
                locked: true,
                alt: "nova descricao",
        });

        assert.equal(atualizado[0].width, 1);
        assert.equal(atualizado[0].height, 1);
        assert.equal(atualizado[0].z, 7);
        assert.equal(atualizado[0].locked, true);
        assert.equal(atualizado[0].alt, "nova descricao");
        assert.equal(atualizado[0].assetId, "asset-1");
});

test("updateImageBlock ignora id inexistente e patch que invalida a imagem", () => {
        const original = bloco();

        assert.deepEqual(updateImageBlock([original], "image-outra", { z: 9 }), [original]);
        assert.deepEqual(updateImageBlock([original], "image-1", { assetId: "" }), [original]);
});

test("remove, mover camada e travar alteram so o alvo", () => {
        const a = bloco({ id: "image-1", z: 0 });
        const b = bloco({ id: "image-2", z: 1 });
        const c = bloco({ id: "image-3", z: 2 });

        assert.deepEqual(removeImageBlock([a, b, c], "image-2").map((item) => item.id), [
                "image-1",
                "image-3",
        ]);

        const frente = moveImageBlockLayer([a, b, c], "image-1", "front");
        const tras = moveImageBlockLayer([a, b, c], "image-3", "back");

        assert.equal(frente.find((item) => item.id === "image-1").z, 1);
        assert.equal(frente.find((item) => item.id === "image-2").z, 0);
        assert.equal(tras.find((item) => item.id === "image-3").z, 1);
        assert.equal(tras.find((item) => item.id === "image-2").z, 2);

        assert.deepEqual(moveImageBlockLayer([a, b, c], "image-1", "back"), [a, b, c]);
        assert.deepEqual(moveImageBlockLayer([a, b, c], "image-3", "front"), [a, b, c]);
        assert.deepEqual(moveImageBlockLayer([a, b, c], "sumiu", "front"), [a, b, c]);

        const travado = toggleImageBlockLock([a, b], "image-2");

        assert.equal(travado[0].locked, false);
        assert.equal(travado[1].locked, true);
});

test("imageBlockFrom exige assetId", () => {
        assert.equal(imageBlockFrom({}, "image-1"), null);
        assert.equal(imageBlockFrom({ naturalWidth: 400, naturalHeight: 200 }, "image-1"), null);
});

test("imageBlockFrom aplica padroes e le a trava", () => {
        const lido = imageBlockFrom(
                {
                        assetId: "asset-1",
                        naturalWidth: 400,
                        naturalHeight: 200,
                        width: 0,
                        height: -5,
                        locked: true,
                },
                "image-9",
                3
        );

        assert.equal(lido.id, "image-9");
        assert.equal(lido.width, DEFAULT_IMAGE_BLOCK_WIDTH);
        assert.equal(lido.height, DEFAULT_IMAGE_BLOCK_HEIGHT);
        assert.equal(lido.z, 3);
        assert.equal(lido.locked, true);
});

test("imageBlocksFrom descarta entradas invalidas e ids repetidos", () => {
        const lidos = imageBlocksFrom([
                { id: "image-1", assetId: "asset-1", naturalWidth: 400, naturalHeight: 200 },
                { id: "image-1", assetId: "asset-2", naturalWidth: 400, naturalHeight: 200 },
                { naturalWidth: 400, naturalHeight: 200 },
                null,
                "x",
        ]);

        assert.equal(lidos.length, 1);
        assert.equal(lidos[0].id, "image-1");
        assert.equal(lidos[0].assetId, "asset-1");
        assert.deepEqual(imageBlocksFrom(null), []);
        assert.deepEqual(imageBlocksFrom("x"), []);
});
