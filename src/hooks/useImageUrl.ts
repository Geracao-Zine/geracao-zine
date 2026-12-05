"use client";

import { useMemo } from "react";
import { getImage } from "@/lib/image-store";
import { urlDaImagem } from "@/lib/imagens/client";

/**
 * URL da imagem: cache local quando os bytes estao nesta sessao, endpoint
 * autenticado quando a referencia veio do banco.
 *
 * As URLs de objeto ficam em cache pelo `assetId`, com a mesma vida util do
 * store de bytes. Revogar na desmontagem nao serve: em StrictMode o React
 * monta, desmonta e monta de novo sem recalcular o `useMemo`, entao a URL
 * revogada continuaria em uso pela miniatura e pelo preview.
 *
 * `zineId` so e necessario na leitura publica: o endpoint usa esse vinculo para
 * liberar uma imagem sem sessao. No editor, o dono ja esta autenticado.
 */
const urls = new Map<string, string>();

function urlFor(assetId: string, zineId?: string | null): string {
        const cached = urls.get(assetId);

        if (cached) {
                return cached;
        }

        const stored = getImage(assetId);

        if (!stored) {
                return urlDaImagem(assetId, zineId);
        }

        const url = URL.createObjectURL(new Blob([new Uint8Array(stored.bytes)], { type: stored.mime }));
        urls.set(assetId, url);

        return url;
}

/** Resolve a URL sem hook, para listas de imagens e desenho de varias camadas. */
export function resolveImageUrl(assetId: string, zineId?: string | null): string {
        return urlFor(assetId, zineId);
}

export function useImageUrl(assetId: string | null, zineId?: string | null): string | null {
        return useMemo(
                () => (assetId ? resolveImageUrl(assetId, zineId) : null),
                [assetId, zineId]
        );
}
