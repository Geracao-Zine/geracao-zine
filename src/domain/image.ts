/**
 * Imagem colocada num painel do zine.
 *
 * Os bytes ficam no armazenamento de objetos (`ImageAsset` no banco + R2) e o
 * rascunho guarda apenas a referencia e a geometria. Recarregar a pagina mantem
 * a imagem; o `Map` de `src/lib/image-store.ts` e so um cache local dos bytes
 * desta sessao.
 *
 * `scale` e um multiplicador unico sobre o tamanho que faz a imagem caber no
 * painel. Nao ha escala horizontal separada da vertical: e o que garante que a
 * imagem nunca apareca esticada.
 */
export type PageImage = {
        /** Id do `ImageAsset` no banco e chave do objeto no storage. */
        assetId: string;
        /** Tamanho em pixels do arquivo original. */
        naturalWidth: number;
        naturalHeight: number;
        /** Multiplicador uniforme sobre o encaixe que cabe no painel. */
        scale: number;
        /** Deslocamento como fracao do painel, para escolher o enquadramento. */
        offsetX: number;
        offsetY: number;
        /** Texto alternativo para leitor de tela e PDF acessivel. */
        alt: string;
};

export const EMPTY_IMAGE_SCALE = 1;
export const EMPTY_IMAGE_OFFSET = 0;

/** Limite de caracteres do texto alternativo; descricao longa deixa de ser util. */
export const IMAGE_ALT_MAX_LENGTH = 300;

function numero(value: unknown, fallback: number): number {
        return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

/** Normaliza o texto alternativo vindo de JSON ou do formulario. */
export function imageAltFrom(value: unknown): string {
        return typeof value === "string" ? value.slice(0, IMAGE_ALT_MAX_LENGTH) : "";
}

function positivo(value: unknown, fallback: number): number {
        const numero = typeof value === "number" && Number.isFinite(value) ? value : fallback;
        return numero > 0 ? numero : fallback;
}

/**
 * Normaliza uma imagem vinda de fora (estado do editor, teste).
 *
 * Devolve null quando falta o `assetId` ou um tamanho natural valido: sem esses
 * dados nao ha como calcular o retangulo de desenho.
 */
export function pageImageFrom(source: unknown): PageImage | null {
        if (!source || typeof source !== "object") {
                return null;
        }

        const dados = source as Record<string, unknown>;
        const assetId = typeof dados.assetId === "string" ? dados.assetId.trim() : "";

        if (!assetId) {
                return null;
        }

        return {
                assetId,
                naturalWidth: positivo(dados.naturalWidth, 0),
                naturalHeight: positivo(dados.naturalHeight, 0),
                scale: positivo(dados.scale, EMPTY_IMAGE_SCALE),
                offsetX: numero(dados.offsetX, EMPTY_IMAGE_OFFSET),
                offsetY: numero(dados.offsetY, EMPTY_IMAGE_OFFSET),
                alt: imageAltFrom(dados.alt),
        };
}

/** Verdadeiro quando o tamanho natural permite desenhar a imagem. */
export function hasDrawableSize(image: PageImage): boolean {
        return image.naturalWidth > 0 && image.naturalHeight > 0;
}

/**
 * Normaliza o mapa de imagens do rascunho.
 *
 * A chave e o id da pagina (`cover` ou id do poema). Entrada invalida e
 * descartada em vez de derrubar o rascunho inteiro, como os demais campos.
 */
export function pageImagesFrom(value: unknown): Record<string, PageImage> {
        if (!value || typeof value !== "object" || Array.isArray(value)) {
                return {};
        }

        const images: Record<string, PageImage> = {};

        for (const [id, raw] of Object.entries(value as Record<string, unknown>)) {
                if (!id.trim()) {
                        continue;
                }

                const image = pageImageFrom(raw);

                if (image) {
                        images[id] = image;
                }
        }

        return images;
}
