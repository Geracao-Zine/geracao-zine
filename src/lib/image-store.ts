/**
 * Cache local dos bytes de imagem desta sessao.
 *
 * A fonte de verdade e o storage de objetos (`ImageAsset` no banco + R2). Este
 * `Map` evita uma nova busca para imagens que acabaram de chegar, mas nao e
 * necessario para persistir: a referencia no rascunho basta para recuperar os
 * bytes pelo endpoint autenticado.
 */
import { urlDaImagem } from "./imagens/client.ts";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type ImageBytes = {
        bytes: Uint8Array;
        /** `image/png` ou `image/jpeg`: os dois formatos que o pdf-lib embute. */
        mime: string;
};

const store = new Map<string, ImageBytes>();
let sequencia = 0;

/** Formatos aceitos pelo `pdf-lib` sem conversao. */
export const ACCEPTED_IMAGE_TYPES = ["image/png", "image/jpeg"] as const;

export function isAcceptedImageType(mime: string): boolean {
        return (ACCEPTED_IMAGE_TYPES as readonly string[]).includes(mime);
}

/** Guarda os bytes no cache e devolve a chave que a pagina usa para referencia-los. */
export function putImage(bytes: Uint8Array, mime: string): string {
        sequencia += 1;
        const assetId = `img-${sequencia}`;
        store.set(assetId, { bytes, mime });

        return assetId;
}

/** Bytes da imagem, ou null quando o cache local nao os tem. */
export function getImage(assetId: string): ImageBytes | null {
        return store.get(assetId) ?? null;
}

export function hasImage(assetId: string): boolean {
        return store.has(assetId);
}

/**
 * Bytes das imagens referenciadas, indexados por `assetId`.
 *
 * A montagem ignora o que a sessao ja perdeu, entao o PDF recebe so o que
 * ainda pode desenhar em vez de falhar por causa de uma chave orfa.
 */
export function imageBytesFor(
        images: Record<string, { assetId: string }>
): Map<string, Uint8Array> {
        const bytes = new Map<string, Uint8Array>();

        for (const image of Object.values(images)) {
                const stored = store.get(image.assetId);

                if (stored) {
                        bytes.set(image.assetId, stored.bytes);
                }
        }

        return bytes;
}

/**
 * Mesmo mapa de `imageBytesFor`, completando o que faltar pelo endpoint.
 *
 * O PDF precisa dos bytes de todas as imagens; apos recarregar, so a referencia
 * no rascunho sobrou. Falha de rede ou de autorizacao deixa a imagem de fora,
 * como antes, em vez de impedir o download do zine inteiro.
 */
export async function loadImageBytesFor(
        images: Record<string, { assetId: string }>,
        zineId?: string | null
): Promise<Map<string, Uint8Array>> {
        const bytes = imageBytesFor(images);

        for (const image of Object.values(images)) {
                if (bytes.has(image.assetId) || !UUID.test(image.assetId)) {
                        continue;
                }

                try {
                        const resposta = await fetch(urlDaImagem(image.assetId, zineId), {
                                credentials: "same-origin",
                        });

                        if (!resposta.ok) {
                                continue;
                        }

                        const mime = resposta.headers.get("content-type")?.split(";")[0]?.trim() ?? "";

                        if (!isAcceptedImageType(mime)) {
                                continue;
                        }

                        const carregados = new Uint8Array(await resposta.arrayBuffer());

                        store.set(image.assetId, { bytes: carregados, mime });
                        bytes.set(image.assetId, carregados);
                } catch {
                        continue;
                }
        }

        return bytes;
}

/** So para teste: zera o store e o contador entre casos. */
export function resetImageStore(): void {
        store.clear();
        sequencia = 0;
}
