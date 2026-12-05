/**
 * Imagem colocada num painel do zine.
 *
 * Os bytes ficam no armazenamento de objetos (`ImageAsset` no banco + R2) e o
 * rascunho guarda apenas a referencia e a geometria. Recarregar a pagina mantem
 * a imagem; o `Map` de `src/lib/image-store.ts` e so um cache local dos bytes
 * desta sessao.
 *
 * `scale` e um multiplicador unico sobre o tamanho que faz a imagem caber no
 * painel. Por padrao a proporcao nunca quebra. O modo livre adiciona
 * `stretchX`/`stretchY`, que deformam a imagem de proposito e so existem
 * quando o autor destrava a proporcao.
 */
export type PageImage = {
        /** Id do `ImageAsset` no banco e chave do objeto no storage. */
        assetId: string;
        /** Tamanho em pixels do arquivo original. */
        naturalWidth: number;
        naturalHeight: number;
        /** Multiplicador uniforme sobre o encaixe que cabe no painel. */
        scale: number;
        /**
         * Deslocamento do enquadramento, de -0.5 a 0.5 em cada eixo.
         *
         * 0 centraliza; os extremos alinham a borda da imagem a borda da
         * moldura, sem abrir faixa branca. So tem efeito no eixo em que a
         * imagem e maior que a moldura.
         */
        offsetX: number;
        offsetY: number;
        /** Multiplicador extra no eixo X; ausente ou 1 mantem a proporcao. */
        stretchX?: number;
        /** Multiplicador extra no eixo Y; ausente ou 1 mantem a proporcao. */
        stretchY?: number;
        /** `true` quando o autor destravou a proporcao no ajuste da imagem. */
        freeAspect?: boolean;
        /** Texto alternativo para leitor de tela e PDF acessivel. */
        alt: string;
};

export const EMPTY_IMAGE_SCALE = 1;
export const EMPTY_IMAGE_OFFSET = 0;
/** Faixa do enquadramento que mantem a imagem cobrindo a moldura. */
export const IMAGE_OFFSET_MIN = -0.5;
export const IMAGE_OFFSET_MAX = 0.5;
/** Limites da deformacao do modo livre, para um JSON corrompido nao explodir. */
export const IMAGE_STRETCH_MIN = 0.2;
export const IMAGE_STRETCH_MAX = 5;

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

function limitado(value: unknown, fallback: number, min: number, max: number): number {
        return Math.min(Math.max(numero(value, fallback), min), max);
}

/**
 * Normaliza uma imagem vinda de fora (estado do editor, teste).
 *
 * Devolve null quando falta o `assetId` ou um tamanho natural valido: sem esses
 * dados nao ha como calcular o retangulo de desenho.
 *
 * `stretchX`, `stretchY` e `freeAspect` so entram no objeto quando o modo livre
 * foi usado. Assim um rascunho antigo continua com exatamente os mesmos campos.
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

        const imagem: PageImage = {
                assetId,
                naturalWidth: positivo(dados.naturalWidth, 0),
                naturalHeight: positivo(dados.naturalHeight, 0),
                scale: positivo(dados.scale, EMPTY_IMAGE_SCALE),
                offsetX: limitado(dados.offsetX, EMPTY_IMAGE_OFFSET, IMAGE_OFFSET_MIN, IMAGE_OFFSET_MAX),
                offsetY: limitado(dados.offsetY, EMPTY_IMAGE_OFFSET, IMAGE_OFFSET_MIN, IMAGE_OFFSET_MAX),
                alt: imageAltFrom(dados.alt),
        };

        const stretchX = limitado(dados.stretchX, 1, IMAGE_STRETCH_MIN, IMAGE_STRETCH_MAX);
        const stretchY = limitado(dados.stretchY, 1, IMAGE_STRETCH_MIN, IMAGE_STRETCH_MAX);
        const deformada = stretchX !== 1 || stretchY !== 1;
        const livre = dados.freeAspect === true || deformada;

        if (livre) {
                imagem.stretchX = stretchX;
                imagem.stretchY = stretchY;
                imagem.freeAspect = true;
        }

        return imagem;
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
