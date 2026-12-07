import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("..", import.meta.url));

function ler(rel) {
        return readFileSync(join(raiz, rel), "utf8");
}

const cartao = ler("src/components/PoemCard/index.tsx");
const canvas = ler("src/components/PageCanvas/index.tsx");
const preview = ler("src/components/PoemPreview/index.tsx");
const review = ler("src/components/ZineWizard/steps/ReviewStep.tsx");
const wizard = ler("src/components/ZineWizard/index.tsx");
const hook = ler("src/hooks/useZineEditor.ts");

test("o cartao da poesia oferece a secao de arquivos e links", () => {
        assert.match(cartao, /Arquivos e links \(\{qrBlocks\.length\}\)/);
        assert.match(cartao, /onClick=\{\(\) => onAddQrBlock\(id\)\}/);
        assert.match(cartao, /\+ Arquivo/);
        assert.match(cartao, /No papel, o QR code abre o link/);
});

test("o cartao edita rotulo, URL, camada, trava e remocao", () => {
        assert.match(cartao, /maxLength=\{QR_LABEL_MAX_LENGTH\}/);
        assert.match(cartao, /maxLength=\{QR_URL_MAX_LENGTH\}/);
        assert.match(cartao, /onQrBlockChange\(id, block\.id, \{ label: e\.target\.value \}\)/);
        assert.match(cartao, /onQrBlockChange\(id, block\.id, \{ url: e\.target\.value \}\)/);
        assert.match(cartao, /onQrBlockLayerChange\(id, block\.id, "back"\)/);
        assert.match(cartao, /onQrBlockLayerChange\(id, block\.id, "front"\)/);
        assert.match(cartao, /onQrBlockLockToggle\(id, block\.id\)/);
        assert.match(cartao, /onRemoveQrBlock\(id, block\.id\)/);
        assert.match(cartao, /Informe um link http ou https para gerar o QR code\./);
});

test("o canvas desenha o QR e o rotulo do bloco", () => {
        assert.match(canvas, /import \{ QR_LABEL_COLOR, QR_LABEL_SIZE, qrMatrix, qrRuns \} from "@\/lib\/qr"/);
        assert.match(canvas, /if \(element\.type === "qr"\)/);
        assert.match(canvas, /const matrix = qrMatrix\(element\.content\.value\)/);
        assert.match(canvas, /const runs = matrix \? qrRuns\(matrix, qr\) : \[\]/);
        assert.match(canvas, /QR code de \$\{nome\}/);
});

test("o preview repassa os blocos de QR para o motor de layout", () => {
        assert.match(preview, /qrBlocks\?: QrBlock\[\]/);
        assert.match(preview, /onQrBlocksChange\?: \(qrBlocks: QrBlock\[\]\) => void/);
        assert.match(preview, /imageBlocks,\s*qrBlocks\s*\)/);
        assert.match(preview, /if \(onQrBlocksChange && qrBlocks && qrBlocks\.length > 0\)/);
});

test("a revisao liga os handlers de QR ao cartao e ao preview", () => {
        assert.match(review, /onAddQrBlock=\{onAddQrBlock\}/);
        assert.match(review, /onRemoveQrBlock=\{onRemoveQrBlock\}/);
        assert.match(review, /onQrBlockChange=\{onQrBlockChange\}/);
        assert.match(review, /onQrBlockLayerChange=\{onQrBlockLayerChange\}/);
        assert.match(review, /onQrBlockLockToggle=\{onQrBlockLockToggle\}/);
        assert.match(review, /qrBlocks=\{poem\.qrBlocks\}/);
        assert.match(review, /onQrBlocksChange=\{\(next\) => onQrBlocksChange\(poem\.id, next\)\}/);
});

test("o wizard liga as acoes de QR do hook", () => {
        for (const acao of [
                "addPoemQrBlock",
                "removePoemQrBlock",
                "changePoemQrBlock",
                "movePoemQrBlockLayer",
                "togglePoemQrBlockLock",
                "changePoemQrBlocks",
        ]) {
                assert.ok(wizard.includes(`editor.${acao}`), `falta a acao ${acao}`);
        }
});

test("o hook usa as operacoes de dominio para manter a geometria", () => {
        assert.match(hook, /addQrBlock\(/);
        assert.match(hook, /removeQrBlock\(/);
        assert.match(hook, /updateQrBlock\(/);
        assert.match(hook, /moveQrBlockLayer\(/);
        assert.match(hook, /toggleQrBlockLock\(/);
        assert.match(hook, /setPoemQrBlocks\(/);
});
