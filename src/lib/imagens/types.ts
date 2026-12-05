import type { ImageMime } from "../image-file.ts";

/** O que a API devolve depois de gravar os bytes. */
export type UploadedImage = {
        id: string;
        mime: ImageMime;
        width: number;
        height: number;
        byteSize: number;
};

export type ResultadoEnvioImagem =
        | { ok: true; imagem: UploadedImage }
        | { ok: false; motivo: string; codigo?: string };

export type ResultadoRemocaoImagem =
        | { ok: true }
        | { ok: false; motivo: string; codigo?: string };
