import { imageMime } from "../image-file.ts";
import {
        IMAGE_MAX_BYTES,
        IMAGE_RECOMPOSE_QUALITY,
        IMAGE_RECOMPOSE_TRIGGER_BYTES,
        printTargetSize,
} from "./limits.ts";

/**
 * Reduz a imagem para o tamanho maximo de impressao antes de enviar.
 *
 * O upload guarda os bytes como vieram; sem esta etapa, uma foto de 8000 px
 * vira dezenas de megabytes no PDF. A recomposicao roda so no navegador, onde
 * ha canvas. Em ambiente sem DOM, devolve o arquivo original e o servidor
 * continua aplicando os limites de sempre.
 */
export async function recomporParaImpressao(
        file: File,
        maxWidth: number,
        maxHeight: number
): Promise<File> {
        if (
                typeof window === "undefined" ||
                typeof document === "undefined" ||
                typeof createImageBitmap !== "function" ||
                maxWidth <= 0 ||
                maxHeight <= 0
        ) {
                return file;
        }

        const cabeca = new Uint8Array(await file.slice(0, 16).arrayBuffer());
        const mime = imageMime(cabeca) ?? (file.type === "image/png" ? "image/png" : "image/jpeg");

        let bitmap: ImageBitmap;

        try {
                bitmap = await createImageBitmap(file);
        } catch {
                return file;
        }

        try {
                const alvo = printTargetSize(bitmap.width, bitmap.height, maxWidth, maxHeight);

                if (alvo.width === 0 || alvo.height === 0) {
                        return file;
                }

                const precisaReduzir = alvo.resized || file.size > IMAGE_MAX_BYTES;
                const precisaRecomprimir =
                        precisaReduzir ||
                        (mime === "image/jpeg" && file.size > IMAGE_RECOMPOSE_TRIGGER_BYTES);

                if (!precisaRecomprimir) {
                        return file;
                }

                const canvas = document.createElement("canvas");
                canvas.width = alvo.width;
                canvas.height = alvo.height;

                const contexto = canvas.getContext("2d");

                if (!contexto) {
                        return file;
                }

                if (mime === "image/jpeg") {
                        contexto.fillStyle = "#ffffff";
                        contexto.fillRect(0, 0, alvo.width, alvo.height);
                }

                contexto.drawImage(bitmap, 0, 0, alvo.width, alvo.height);

                const blob = await new Promise<Blob | null>((resolve) =>
                        canvas.toBlob(resolve, mime, IMAGE_RECOMPOSE_QUALITY)
                );

                if (!blob) {
                        return file;
                }

                // Nao piora o que ja estava dentro do limite sem precisar reduzir.
                if (!precisaReduzir && blob.size >= file.size) {
                        return file;
                }

                const extensao = mime === "image/png" ? ".png" : ".jpg";
                const nome = /\.[^.]+$/.test(file.name)
                        ? file.name.replace(/\.[^.]+$/, extensao)
                        : `${file.name}${extensao}`;

                return new File([blob], nome, { type: mime });
        } finally {
                bitmap.close();
        }
}
