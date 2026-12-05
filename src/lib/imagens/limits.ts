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
