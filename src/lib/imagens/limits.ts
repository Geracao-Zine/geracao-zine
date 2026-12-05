/**
 * Limites do upload de imagem.
 *
 * O corpo da requisicao passa pela funcao da Vercel no ambiente de
 * desenvolvimento, e o teto dela e 4,5 MB. Quatro mebibytes deixam folga para o
 * envelope multipart sem depender de um limite que muda por plano.
 */
export const IMAGE_MAX_BYTES = 4 * 1024 * 1024;

/** Dimensao maxima de cada lado, contra cabecalho corrompido ou bomba. */
export const IMAGE_MAX_DIMENSION = 8000;

/** Teto de pixels, independente do formato do arquivo. */
export const IMAGE_MAX_PIXELS = 40_000_000;

export const IMAGE_MAX_BYTES_LABEL = "4 MB";

/**
 * Teto do arquivo original, antes da recomposicao.
 *
 * Uma foto de celular pode passar de 4 MB e ainda caber no zine depois de
 * reduzida para o tamanho de impressao. Este limite existe para nao decodificar
 * um arquivo absurdo no navegador.
 */
export const IMAGE_MAX_INPUT_BYTES = 20 * 1024 * 1024;
export const IMAGE_MAX_INPUT_BYTES_LABEL = "20 MB";

/** Imagens por zine: a maior dobra fixa tem 16 paginas. */
export const IMAGE_MAX_PER_ZINE = 16;

/** Densidade usada para calcular o tamanho maximo de impressao. */
export const IMAGE_PRINT_DPI = 300;

/** Qualidade do JPEG ao recompor; o suficiente para impressao sem inflar o PDF. */
export const IMAGE_RECOMPOSE_QUALITY = 0.82;

/** Acima disso o JPEG e recomprimido mesmo que ja caiba nas dimensoes. */
export const IMAGE_RECOMPOSE_TRIGGER_BYTES = 1024 * 1024;

/** Teto de referencia do PDF com o zine cheio, usado no teste de 7.8. */
export const PDF_MAX_BYTES = 32 * 1024 * 1024;

export type PrintPixels = {
        width: number;
        height: number;
};

export type PrintTargetSize = PrintPixels & {
        /** Verdadeiro quando a imagem original foi reduzida. */
        resized: boolean;
};

function positivo(value: number): number {
        return Number.isFinite(value) && value > 0 ? value : 0;
}

/** Converte pontos tipograficos em pixels na densidade de impressao. */
export function printPixelsFor(
        widthPt: number,
        heightPt: number,
        dpi = IMAGE_PRINT_DPI
): PrintPixels {
        const largura = positivo(widthPt);
        const altura = positivo(heightPt);

        if (largura === 0 || altura === 0) {
                return { width: 0, height: 0 };
        }

        return {
                width: Math.max(1, Math.round((largura / 72) * dpi)),
                height: Math.max(1, Math.round((altura / 72) * dpi)),
        };
}

/**
 * Reduz a imagem para caber no alvo, sem nunca ampliar.
 *
 * O alvo e o tamanho que a imagem ocupa no papel a 300 dpi. Manter a razao de
 * aspecto evita que a recomposicao introduza deformacao antes da escala.
 */
export function printTargetSize(
        width: number,
        height: number,
        maxWidth: number,
        maxHeight: number
): PrintTargetSize {
        const largura = positivo(width);
        const altura = positivo(height);
        const limiteX = positivo(maxWidth);
        const limiteY = positivo(maxHeight);

        if (largura === 0 || altura === 0 || limiteX === 0 || limiteY === 0) {
                return { width: 0, height: 0, resized: false };
        }

        const escala = Math.min(1, limiteX / largura, limiteY / altura);

        return {
                width: Math.max(1, Math.round(largura * escala)),
                height: Math.max(1, Math.round(altura * escala)),
                resized: escala < 1,
        };
}

/** Substituir a imagem da mesma pagina nao conta como uma imagem nova. */
export function podeAdicionarImagem(
        images: Record<string, unknown>,
        id: string,
        max = IMAGE_MAX_PER_ZINE
): boolean {
        return Object.prototype.hasOwnProperty.call(images, id) || Object.keys(images).length < max;
}

export function mensagemLimiteImagens(max = IMAGE_MAX_PER_ZINE): string {
        return `Um zine pode ter no máximo ${max} imagens. Remova uma imagem antes de adicionar outra.`;
}
