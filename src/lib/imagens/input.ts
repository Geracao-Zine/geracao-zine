import { imageMime, naturalSize } from "../image-file.ts";
import type { ImageMime } from "../image-file.ts";
import { ImageError } from "./errors.ts";
import {
        IMAGE_MAX_BYTES,
        IMAGE_MAX_BYTES_LABEL,
        IMAGE_MAX_DIMENSION,
        IMAGE_MAX_PIXELS,
} from "./limits.ts";

export type ValidatedImage = {
        bytes: Uint8Array;
        mime: ImageMime;
        width: number;
        height: number;
        byteSize: number;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isImageId(value: string): boolean {
        return UUID.test(value);
}

/**
 * Valida o arquivo pelo conteudo, nunca pelo `type` ou pela extensao.
 *
 * O tipo declarado pelo navegador vem do sistema operacional e pode mentir;
 * os bytes de assinatura sao o que o `pdf-lib` vai encontrar depois.
 */
export async function validateImageFile(value: unknown): Promise<ValidatedImage> {
        if (!(value instanceof File)) {
                throw new ImageError("arquivo_ausente", 400);
        }

        if (value.size === 0) {
                throw new ImageError("imagem_vazia", 400);
        }

        if (value.size > IMAGE_MAX_BYTES) {
                throw new ImageError(
                        "imagem_grande",
                        413,
                        `A imagem pode ter no máximo ${IMAGE_MAX_BYTES_LABEL}.`
                );
        }

        const bytes = new Uint8Array(await value.arrayBuffer());
        const mime = imageMime(bytes);

        if (!mime) {
                throw new ImageError("formato_invalido", 415, "Use PNG ou JPEG.");
        }

        const size = naturalSize(bytes);

        if (!size) {
                throw new ImageError("imagem_invalida", 415, "Não foi possível ler a imagem.");
        }

        if (
                size.width > IMAGE_MAX_DIMENSION ||
                size.height > IMAGE_MAX_DIMENSION ||
                size.width * size.height > IMAGE_MAX_PIXELS
        ) {
                throw new ImageError(
                        "imagem_grande",
                        413,
                        "A imagem tem dimensões grandes demais para o zine."
                );
        }

        return { bytes, mime, width: size.width, height: size.height, byteSize: bytes.byteLength };
}
