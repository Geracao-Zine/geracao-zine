import type { PageImage } from "../domain/image.ts";
import {
        hasDrawableSize,
        IMAGE_OFFSET_MAX,
        IMAGE_OFFSET_MIN,
        IMAGE_STRETCH_MAX,
        IMAGE_STRETCH_MIN,
} from "../domain/image.ts";
import { IMAGE_MAX_SCALE } from "./pdf/layout.ts";
import { coverImageRect, imageClip, imageRect } from "./pdf/image-layout.ts";
import type { ImageBox, ImageRect } from "./pdf/image-layout.ts";

export { imageBoxFor, imageClip } from "./pdf/image-layout.ts";
export type { ImageBox, ImageRect } from "./pdf/image-layout.ts";

/** Retangulo visivel da imagem, normalizado em relacao ao arquivo original. */
export type ImageCropRect = {
        x: number;
        y: number;
        width: number;
        height: number;
};

/** Alcas do ajuste: quatro cantos e quatro bordas. */
export type ImageHandle = "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w";

/** `fit` deixa a imagem inteira visivel; `cover` preenche a caixa, como a capa. */
export type ImageFitMode = "fit" | "cover";

/** Abaixo disso a imagem some no papel e o ajuste perde utilidade. */
export const IMAGE_ADJUST_MIN_SCALE = 0.2;

const SNAP_RATIO = 0.04;

export function imageRectFor(
        image: PageImage,
        box: ImageBox,
        mode: ImageFitMode
): ImageRect | null {
        return mode === "cover" ? coverImageRect(image, box) : imageRect(image, box);
}

export function imageFillScale(
        image: PageImage,
        box: ImageBox,
        mode: ImageFitMode = "fit"
): number {
        if (mode === "cover" || !hasDrawableSize(image) || box.width <= 0 || box.height <= 0) {
                return 1;
        }

        const fit = Math.min(box.width / image.naturalWidth, box.height / image.naturalHeight);
        const cover = Math.max(box.width / image.naturalWidth, box.height / image.naturalHeight);

        return fit > 0 ? Math.min(Math.max(cover / fit, IMAGE_ADJUST_MIN_SCALE), IMAGE_MAX_SCALE) : 1;
}

export function isFreeAspect(image: PageImage): boolean {
        return (
                image.freeAspect === true ||
                (image.stretchX ?? 1) !== 1 ||
                (image.stretchY ?? 1) !== 1
        );
}

/** Direcao para fora da caixa usada por cada alca. */
function outwardNormal(handle: ImageHandle): { x: number; y: number } {
        const x = handle.includes("w") ? -1 : handle.includes("e") ? 1 : 0;
        const y = handle.includes("n") ? -1 : handle.includes("s") ? 1 : 0;
        const tamanho = Math.hypot(x, y);

        return tamanho === 0 ? { x: 0, y: 0 } : { x: x / tamanho, y: y / tamanho };
}

/**
 * Escala uniforme a partir do arraste de uma alca.
 *
 * Projeta o movimento na direcao para fora da alca, entao arrastar uma borda
 * lateral nao muda a escala por acidente. O centro da caixa e o ponto fixo:
 * ampliar e diminuir acontece simetricamente.
 */
export function scaleForDrag(
        handle: ImageHandle,
        startPointer: { x: number; y: number },
        pointer: { x: number; y: number },
        box: ImageBox,
        startScale: number
): number {
        const normal = outwardNormal(handle);
        const center = { x: box.width / 2, y: box.height / 2 };
        const startProjection =
                (startPointer.x - center.x) * normal.x +
                (startPointer.y - center.y) * normal.y;
        const currentProjection =
                (pointer.x - center.x) * normal.x + (pointer.y - center.y) * normal.y;

        if (startProjection <= 0) {
                return startScale;
        }

        const escala = startScale * (currentProjection / startProjection);

        return Math.min(Math.max(escala, IMAGE_ADJUST_MIN_SCALE), IMAGE_MAX_SCALE);
}

/**
 * Deformacao do modo livre, por eixo.
 *
 * Cada alca mexe so nos eixos que ela toca: as bordas laterais esticam a
 * largura, as superior e inferior esticam a altura, e os cantos mexem nos dois.
 */
export function stretchForDrag(
        handle: ImageHandle,
        startPointer: { x: number; y: number },
        pointer: { x: number; y: number },
        box: ImageBox,
        startStretchX: number,
        startStretchY: number
): { stretchX: number; stretchY: number } {
        const center = { x: box.width / 2, y: box.height / 2 };
        const startHalfWidth = Math.abs(startPointer.x - center.x);
        const startHalfHeight = Math.abs(startPointer.y - center.y);
        const currentHalfWidth = Math.abs(pointer.x - center.x);
        const currentHalfHeight = Math.abs(pointer.y - center.y);
        const ratioX = startHalfWidth > 0 ? currentHalfWidth / startHalfWidth : 1;
        const ratioY = startHalfHeight > 0 ? currentHalfHeight / startHalfHeight : 1;
        const mexeX = handle.includes("w") || handle.includes("e");
        const mexeY = handle.includes("n") || handle.includes("s");
        const stretchX = mexeX ? startStretchX * ratioX : startStretchX;
        const stretchY = mexeY ? startStretchY * ratioY : startStretchY;

        return {
                stretchX: Math.min(Math.max(stretchX, IMAGE_STRETCH_MIN), IMAGE_STRETCH_MAX),
                stretchY: Math.min(Math.max(stretchY, IMAGE_STRETCH_MIN), IMAGE_STRETCH_MAX),
        };
}

/** Encaixa a escala no tamanho que cabe inteiro e no que cobre o painel. */
export function snapScale(
        scale: number,
        image: PageImage,
        box: ImageBox,
        mode: ImageFitMode = "fit"
): number {
        const alvos = mode === "cover" ? [1] : [1, imageFillScale(image, box, mode)];

        for (const alvo of alvos) {
                if (Math.abs(scale - alvo) <= alvo * SNAP_RATIO) {
                        return alvo;
                }
        }

        return scale;
}

/** Voltar a proporcao travada encaixa a deformacao em 1 sem salto visivel. */
export function snapStretch(value: number): number {
        return Math.abs(value - 1) <= SNAP_RATIO ? 1 : value;
}

function limitar(value: number, min: number, max: number): number {
        return Math.min(Math.max(value, min), max);
}

/**
 * Calcula o deslocamento que mantem o centro da imagem no lugar.
 *
 * `imageRect` posiciona pelo canto; sem esta conta, mudar a escala faria a
 * imagem "fugir" para o canto oposto.
 */
export function geometryPatch(
        base: PageImage,
        box: ImageBox,
        mode: ImageFitMode,
        next: Partial<Pick<PageImage, "scale" | "stretchX" | "stretchY" | "freeAspect">>
): Partial<PageImage> {
        const startRect = imageRectFor(base, box, mode);
        const candidate = { ...base, ...next, offsetX: 0, offsetY: 0 };
        const nextRect = imageRectFor(candidate, box, mode);

        if (!startRect || !nextRect) {
                return next;
        }

        const centerX = startRect.x + startRect.width / 2;
        const centerY = startRect.y + startRect.height / 2;
        const overflowX = Math.max(0, nextRect.width - box.width);
        const overflowY = Math.max(0, nextRect.height - box.height);

        return {
                ...next,
                offsetX:
                        overflowX > 0
                                ? limitar((centerX - box.width / 2) / overflowX, IMAGE_OFFSET_MIN, IMAGE_OFFSET_MAX)
                                : 0,
                offsetY:
                        overflowY > 0
                                ? limitar((centerY - box.height / 2) / overflowY, IMAGE_OFFSET_MIN, IMAGE_OFFSET_MAX)
                                : 0,
        };
}

/**
 * Move o enquadramento sem tocar na escala.
 *
 * O delta chega em pontos da moldura. A sobra de cada eixo e o quanto a imagem
 * passa da moldura; dividir o delta por ela converte pixels em fracao. O limite
 * de -0.5 a 0.5 impede que a borda da imagem entre na moldura.
 */
export function panPatch(
        image: PageImage,
        box: ImageBox,
        mode: ImageFitMode,
        start: Pick<PageImage, "offsetX" | "offsetY">,
        delta: { x: number; y: number }
): Partial<PageImage> {
        const rect = imageRectFor(image, box, mode);

        if (!rect) {
                return {};
        }

        const overflowX = Math.max(0, rect.width - box.width);
        const overflowY = Math.max(0, rect.height - box.height);

        return {
                offsetX:
                        overflowX > 0
                                ? limitar(start.offsetX + delta.x / overflowX, IMAGE_OFFSET_MIN, IMAGE_OFFSET_MAX)
                                : 0,
                offsetY:
                        overflowY > 0
                                ? limitar(start.offsetY + delta.y / overflowY, IMAGE_OFFSET_MIN, IMAGE_OFFSET_MAX)
                                : 0,
        };
}

/** Retangulo de recorte visivel, derivado da escala e do deslocamento salvos. */
export function visibleCropRect(
        image: PageImage,
        box: ImageBox,
        mode: ImageFitMode = "fit"
): ImageCropRect | null {
        const rect = imageRectFor(image, box, mode);

        if (!rect || rect.width <= 0 || rect.height <= 0) {
                return null;
        }

        const clip = imageClip(rect, box);

        if (clip.width <= 0 || clip.height <= 0) {
                return null;
        }

        return {
                x: limitar((clip.x - rect.x) / rect.width, 0, 1),
                y: limitar((clip.y - rect.y) / rect.height, 0, 1),
                width: limitar(clip.width / rect.width, 0, 1),
                height: limitar(clip.height / rect.height, 0, 1),
        };
}

/** Volta ao centro sem mexer na escala: o recorte reversivel do enquadramento. */
export function centralizePatch(): Partial<PageImage> {
        return { offsetX: 0, offsetY: 0 };
}

/** Volta ao encaixe original, com proporcao travada e sem deslocamento. */
export function resetImagePatch(): Partial<PageImage> {
        return {
                scale: 1,
                offsetX: 0,
                offsetY: 0,
                stretchX: 1,
                stretchY: 1,
                freeAspect: false,
        };
}

/** Amplia ate cobrir o painel inteiro, mantendo a proporcao. */
export function fillImagePatch(
        image: PageImage,
        box: ImageBox,
        mode: ImageFitMode = "fit"
): Partial<PageImage> {
        return geometryPatch(image, box, mode, {
                scale: imageFillScale(image, box, mode),
                stretchX: 1,
                stretchY: 1,
                freeAspect: false,
        });
}
