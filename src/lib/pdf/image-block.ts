import type { ImageBlock } from "../../domain/image-block.ts";
import { imageRect } from "./image-layout.ts";
import type { ImageBox } from "./image-layout.ts";
import type { PanelImageElement, PanelRect } from "./panel-elements.ts";

/** Caixa da imagem recortada para dentro do painel, como texto e formas. */
export function imageBlockFrame(
        block: ImageBlock,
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
 * Diagrama uma imagem posicionada com a mesma escala e o mesmo recorte de
 * `PageImage`.
 *
 * `rect` e o desenho da imagem e `clip` e a moldura: o preview recorta pelo
 * `clipPath` e o PDF repete a conta em `drawPanelImage`. Assim uma imagem
 * ampliada continua uniforme e o excedente fica cortado pela moldura.
 */
export function imageBlockRect(
        block: ImageBlock,
        panelWidth: number,
        panelHeight: number
): PanelImageElement | null {
        const frame = imageBlockFrame(block, panelWidth, panelHeight);
        const box: ImageBox = { width: frame.width, height: frame.height };
        const draw = imageRect(block, box);

        if (!draw) {
                return null;
        }

        return {
                type: "image",
                id: block.id,
                rect: {
                        x: frame.x + draw.x,
                        y: frame.y + draw.y,
                        width: draw.width,
                        height: draw.height,
                },
                clip: frame,
                content: { assetId: block.assetId },
                locked: block.locked,
                z: block.z,
        };
}

