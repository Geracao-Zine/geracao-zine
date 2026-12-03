import type { PageImage } from "../../domain/image.ts";
import { hasDrawableSize } from "../../domain/image.ts";
import { coverImageRect, imageBoxFor, imageRect } from "./image-layout.ts";
import type { ImageBox, ImageRect } from "./image-layout.ts";
import { PRINT_DPI_TARGET } from "./layout.ts";

/** Pontos tipograficos por polegada: a unidade usada pelas medidas do PDF. */
const PT_PER_INCH = 72;

export type PrintResolution = {
        /** Densidade efetiva no tamanho em que a imagem sera impressa. */
        dpi: number;
        abaixoDoAlvo: boolean;
};

/**
 * Densidade efetiva de uma imagem desenhada num retangulo do PDF.
 *
 * A imagem preserva a proporcao, entao as duas contas deveriam dar o mesmo
 * numero. O menor dos dois lados e a escolha conservadora: se houver arredonda-
 * mento ou um retangulo deformado, o aviso nao promete mais definicao do que a
 * impressao entrega.
 */
export function imageDpi(image: PageImage, rect: ImageRect | null): number | null {
        if (!rect || !hasDrawableSize(image)) {
                return null;
        }

        const larguraPolegadas = rect.width / PT_PER_INCH;
        const alturaPolegadas = rect.height / PT_PER_INCH;

        if (
                !Number.isFinite(larguraPolegadas) ||
                !Number.isFinite(alturaPolegadas) ||
                larguraPolegadas <= 0 ||
                alturaPolegadas <= 0
        ) {
                return null;
        }

        const dpi = Math.min(
                image.naturalWidth / larguraPolegadas,
                image.naturalHeight / alturaPolegadas
        );

        return Number.isFinite(dpi) ? dpi : null;
}

export function printResolutionFor(
        image: PageImage,
        rect: ImageRect | null
): PrintResolution | null {
        const dpi = imageDpi(image, rect);

        return dpi === null ? null : { dpi, abaixoDoAlvo: dpi < PRINT_DPI_TARGET };
}

/** Resolucao da capa, que cobre o painel inteiro. */
export function coverPrintResolution(
        image: PageImage,
        panel: ImageBox
): PrintResolution | null {
        return printResolutionFor(image, coverImageRect(image, panel));
}

/** Resolucao da imagem de uma poesia, na faixa reservada do painel. */
export function poemPrintResolution(
        image: PageImage,
        panel: ImageBox,
        inset = 0,
        pageNumbers = false
): PrintResolution | null {
        const box = imageBoxFor(panel.width, panel.height, inset, pageNumbers);

        return printResolutionFor(image, imageRect(image, box));
}
