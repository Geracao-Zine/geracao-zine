import assert from "node:assert/strict";
import { test } from "node:test";

const { imageMime, naturalSize } = await import("../src/lib/image-file.ts");

function jpegComSegmentos(segmentos) {
        const bytes = [0xff, 0xd8];

        for (const segmento of segmentos) {
                bytes.push(...segmento);
        }

        return Uint8Array.from(bytes);
}

function segmento(marcador, payload = []) {
        const tamanho = payload.length + 2;

        return [0xff, marcador, (tamanho >> 8) & 0xff, tamanho & 0xff, ...payload];
}

function sof(marcador, largura, altura) {
        return segmento(marcador, [
                0x08,
                (altura >> 8) & 0xff,
                altura & 0xff,
                (largura >> 8) & 0xff,
                largura & 0xff,
                0x03,
                0x01,
                0x11,
                0x00,
                0x02,
                0x11,
                0x01,
                0x03,
                0x11,
                0x01,
        ]);
}

test("le a largura e a altura de um JPEG com SOF0", () => {
        const bytes = jpegComSegmentos([segmento(0xe0, [0, 0]), sof(0xc0, 200, 100)]);

        assert.deepEqual(naturalSize(bytes), { width: 200, height: 100 });
});

test("aceita SOF2 de JPEG progressivo", () => {
        const bytes = jpegComSegmentos([sof(0xc2, 640, 480)]);

        assert.deepEqual(naturalSize(bytes), { width: 640, height: 480 });
});

test("pula segmentos que nao sao SOF antes de achar as dimensoes", () => {
        const bytes = jpegComSegmentos([
                segmento(0xe1, [1, 2, 3, 4]),
                segmento(0xc4, [5, 6, 7, 8]),
                sof(0xc0, 1024, 768),
        ]);

        assert.deepEqual(naturalSize(bytes), { width: 1024, height: 768 });
});

test("JPEG truncado nao inventa dimensoes", () => {
        assert.equal(naturalSize(Uint8Array.from([0xff, 0xd8])), null);
        assert.equal(naturalSize(Uint8Array.from([0xff, 0xd8, 0xff, 0xc0])), null);
        assert.equal(naturalSize(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0x00])), null);
});

test("JPEG sem SOF nao inventa dimensoes", () => {
        const bytes = jpegComSegmentos([segmento(0xe0, [0, 0]), segmento(0xda, [1, 2])]);

        assert.equal(naturalSize(bytes), null);
});

test("SOF com largura ou altura zero nao vira tamanho", () => {
        assert.equal(naturalSize(jpegComSegmentos([sof(0xc0, 0, 100)])), null);
        assert.equal(naturalSize(jpegComSegmentos([sof(0xc0, 100, 0)])), null);
});

test("a assinatura identifica PNG e JPEG pelos bytes", () => {
        assert.equal(imageMime(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0])), "image/jpeg");
        assert.equal(
                imageMime(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
                "image/png"
        );
        assert.equal(imageMime(Uint8Array.from([1, 2, 3])), null);
});
