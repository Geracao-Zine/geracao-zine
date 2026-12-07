import { prisma } from "../../../../lib/prisma.ts";
import { isSameOrigin, json } from "../../../../lib/http.ts";
import { logError } from "../../../../lib/log.ts";
import { parseDraft } from "../../../../domain/index.ts";
import {
        ImageError,
        deleteImageAsset,
        getImageAsset,
        getImageStorage,
        getOwnedImageAsset,
        isImageId,
} from "../../../../lib/imagens/index.ts";
import { ZineError, ownerIdFromSession } from "../../../../lib/zines/index.ts";

export const runtime = "nodejs";

type Contexto = { params: Promise<{ id: string }> };

function falha(error: unknown): Response {
        if (error instanceof ImageError) {
                return json({ error: error.code, message: error.message }, error.status);
        }

        if (error instanceof ZineError) {
                return json({ error: error.code, message: error.message }, error.status);
        }

        logError("Falha na API de imagens:", error);

        return json({ error: "falha_interna" }, 500);
}

async function idDoPedido(contexto: Contexto): Promise<string> {
        const { id } = await contexto.params;

        return id;
}

/**
 * A imagem so sai para o dono ou para quem esta lendo um zine publico que a
 * referencia.
 *
 * O `?zine=` e o que permite uma leitura publica sem sessao sem tornar o bucket
 * publico: a rota confere a visibilidade e o conteudo do zine antes de buscar
 * os bytes. Sem esse vinculo, um id vazado nao vira uma imagem aberta.
 */
async function podeLer(
        request: Request,
        asset: Awaited<ReturnType<typeof getImageAsset>>,
        viewerId: string | null
): Promise<boolean> {
        if (!asset) {
                return false;
        }

        if (viewerId === asset.ownerId) {
                return true;
        }

        const zineId = new URL(request.url).searchParams.get("zine");

        if (!zineId || !isImageId(zineId)) {
                return false;
        }

        const zine = await prisma.zine.findFirst({
                where: { id: zineId, deletedAt: null },
                select: { ownerId: true, visibility: true, content: true },
        });

        if (!zine || zine.ownerId !== asset.ownerId || zine.visibility !== "public") {
                return false;
        }

        const draft = parseDraft(JSON.stringify(zine.content));

        return Boolean(
                draft &&
                        Object.values(draft.images).some((image) => image.assetId === asset.id)
        );
}

export async function GET(request: Request, contexto: Contexto): Promise<Response> {
        try {
                const id = await idDoPedido(contexto);

                if (!isImageId(id)) {
                        return json({ error: "imagem_nao_encontrada" }, 404);
                }

                const asset = await getImageAsset(prisma, id);
                const viewerId = await ownerIdFromSession(request, { exigirAceite: false }).catch(
                        () => null
                );
                const publica = await podeLer(request, asset, viewerId);

                if (!asset || !publica) {
                        return json({ error: "imagem_nao_encontrada" }, 404);
                }

                const bytes = await getImageStorage().get(asset.storageKey);

                if (!bytes) {
                        return json({ error: "imagem_nao_encontrada" }, 404);
                }

                const corpo = bytes.buffer.slice(
                        bytes.byteOffset,
                        bytes.byteOffset + bytes.byteLength
                ) as ArrayBuffer;

                return new Response(corpo, {
                        status: 200,
                        headers: {
                                "content-type": asset.mime,
                                "content-length": String(bytes.byteLength),
                                "cache-control":
                                        viewerId === asset.ownerId
                                                ? "private, max-age=3600"
                                                : "public, max-age=31536000, immutable",
                                "x-content-type-options": "nosniff",
                        },
                });
        } catch (error) {
                return falha(error);
        }
}

export async function DELETE(request: Request, contexto: Contexto): Promise<Response> {
        if (!isSameOrigin(request)) {
                return json({ error: "origem_invalida" }, 403);
        }

        try {
                const ownerId = await ownerIdFromSession(request);
                const id = await idDoPedido(contexto);
                const asset = await getOwnedImageAsset(prisma, ownerId, id);

                await getImageStorage().delete(asset.storageKey);
                await deleteImageAsset(prisma, ownerId, id);

                return new Response(null, { status: 204 });
        } catch (error) {
                return falha(error);
        }
}
