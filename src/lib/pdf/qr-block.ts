import type { QrBlock } from "../../domain/qr-block.ts";
import { QR_LABEL_SIZE } from "../qr.ts";
import type { PanelQrElement, PanelRect } from "./panel-elements.ts";

const LABEL_GAP = 4;

/** Caixa do bloco recortada para dentro do painel, como texto e formas. */
export function qrBlockFrame(
        block: QrBlock,
        panelWidth: number,
        panelHeight: number
): PanelRect {
        const width = Math.min(Math.max(block.width, 1), Math.max(panelWidth, 1));
        const height = Math.min(Math.max(block.height, 1), Math.max(panelHeight, 1));

        return {
                x: Math.min(Math.max(block.x, 0), Math.max(panelWidth - width, 0)),
                y: Math.min(Math.max(block.y, 0), Math.max(panelHeight - height, 0)),
                width,
                height,
        };
}

/**
 * Diagrama o bloco de arquivo como um QR code quadrado com rotulo opcional.
 *
 * O retangulo do elemento e a caixa inteira, usada pelo canvas para selecionar
 * e arrastar. O quadrado do QR fica em `content.qr`; o rotulo ocupa a faixa
 * inferior. Preview e PDF leem a mesma geometria.
 */
export function qrBlockRect(
        block: QrBlock,
        panelWidth: number,
        panelHeight: number
): PanelQrElement {
        const frame = qrBlockFrame(block, panelWidth, panelHeight);
        const label = block.label.trim();
        const labelHeight = label ? QR_LABEL_SIZE + LABEL_GAP : 0;
        const size = Math.max(
                1,
                Math.min(frame.width, Math.max(1, frame.height - labelHeight))
        );

        return {
                type: "qr",
                id: block.id,
                rect: frame,
                content: {
                        value: block.url,
                        label,
                        qr: {
                                x: frame.x + (frame.width - size) / 2,
                                y: frame.y,
                                width: size,
                                height: size,
                        },
                },
                locked: block.locked,
                z: block.z,
        };
}
