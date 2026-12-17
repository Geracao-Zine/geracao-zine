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
 * Asset que hoje e a foto de perfil de uma conta ativa.
 *
 * A foto de perfil nao pertence a zine nenhum, entao o vinculo com `?zine=` nao
 * serve para ela. Aqui o vinculo e o `avatarAssetId`: a imagem sai apenas
 * enquanto for o avatar de alguem, e deixa de sair no instante em que a pessoa
 * troca a foto ou sai da conta.
 *
 * Perfil privado nao bloqueia a foto: a lista de conexoes de um autor publico
 * mostra nome e avatar de quem a segue mesmo com perfil fechado, escondendo so o
 * id e o @. Exigir `profilePublic` aqui deixaria essas fotos quebradas.
 */
async function eAvatarDeContaAtiva(assetId: string, ownerId: string): Promise<boolean> {
        const dono = await prisma.user.findFirst({
                where: {
                        id: ownerId,
                        avatarAssetId: assetId,
                        deactivatedAt: null,
                        deletedAt: null,
                },
                select: { id: true },
        });

        return dono !== null;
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
        viewerId: string | null,
        eAvatar: () => Promise<boolean>
): Promise<boolean> {
        if (!asset) {
                return false;
        }

        if (viewerId === asset.ownerId) {
                return true;
        }

        const zineId = new URL(request.url).searchParams.get("zine");

        // O zine vem primeiro porque o caso comum de imagem publica ja sai daqui
        // sem tocar no banco do avatar; sem `?zine=` este trecho nao consulta nada.
        if (!zineId || !isImageId(zineId)) {
                return eAvatar();
        }

        const zine = await prisma.zine.findFirst({
                where: { id: zineId, deletedAt: null },
                select: { ownerId: true, visibility: true, content: true },
        });

        if (!zine || zine.ownerId !== asset.ownerId || zine.visibility !== "public") {
                return eAvatar();
        }

        const draft = parseDraft(JSON.stringify(zine.content));

        if (draft && Object.values(draft.images).some((image) => image.assetId === asset.id)) {
                return true;
        }

        return eAvatar();
}

/**
 * Cache da imagem servida.
 *
 * Zine publico nunca muda de bytes: o asset e imutavel e a URL morre junto com o
 * zine, entao vale o cache longo. A foto de perfil e diferente — ela pode ser
 * trocada ou removida, e com `immutable` quem ja baixou continuaria vendo a foto
 * antiga por um ano. Por isso o avatar tem cache curto, e a troca aparece.
 */
async function cacheDaImagem(proprio: boolean, eAvatar: () => Promise<boolean>): Promise<string> {
        if (proprio) {
                return "private, max-age=3600";
        }

        return (await eAvatar()) ? "public, max-age=300" : "public, max-age=31536000, immutable";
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
                // Preguicosa e memorizada: a mesma resposta serve a permissao e ao
                // cache, e o caminho de zine publico nao chega a consultar o avatar.
                let avatarVisto: boolean | null = null;
                const eAvatar = async (): Promise<boolean> => {
                        avatarVisto ??= asset ? await eAvatarDeContaAtiva(asset.id, asset.ownerId) : false;

                        return avatarVisto;
                };

                const publica = await podeLer(request, asset, viewerId, eAvatar);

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
                                "cache-control": await cacheDaImagem(viewerId === asset.ownerId, eAvatar),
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
