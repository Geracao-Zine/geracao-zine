import { randomUUID } from "node:crypto";
import { prisma } from "../../../lib/prisma.ts";
import { isSameOrigin, json } from "../../../lib/http.ts";
import { logError } from "../../../lib/log.ts";
import {
        ImageError,
        IMAGE_MAX_BYTES,
        IMAGE_MAX_BYTES_LABEL,
        createImageAsset,
        getImageStorage,
        imageStorageKey,
        validateImageFile,
} from "../../../lib/imagens/index.ts";
import { ZineError, ownerIdFromSession } from "../../../lib/zines/index.ts";

export const runtime = "nodejs";

// O `content-length` inclui o envelope multipart. A folga evita recusar um
// arquivo que esta exatamente no limite por causa dos poucos bytes do campo.
const MULTIPART_SLACK = 256 * 1024;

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

/**
 * Recebe a imagem pelo servidor e grava no bucket.
 *
 * O upload direto do navegador para o R2 evitaria o limite de corpo da funcao,
 * mas exigiria CORS, URL pre-assinada e um segundo passo de confirmacao. Nesta
 * fase o limite de 4 MB cabe no teto da Vercel e permite validar os bytes antes
 * de gravar; a recomposicao de fotos maiores fica para a #53.
 */
export async function POST(request: Request): Promise<Response> {
        if (!isSameOrigin(request)) {
                return json({ error: "origem_invalida" }, 403);
        }

        try {
                const ownerId = await ownerIdFromSession(request);
                const declarado = Number(request.headers.get("content-length") ?? "0");

                if (Number.isFinite(declarado) && declarado > IMAGE_MAX_BYTES + MULTIPART_SLACK) {
                        throw new ImageError(
                                "imagem_grande",
                                413,
                                `A imagem pode ter no máximo ${IMAGE_MAX_BYTES_LABEL}.`
                        );
                }

                let form: FormData;

                try {
                        form = await request.formData();
                } catch {
                        throw new ImageError("corpo_invalido", 400, "Não foi possível ler o arquivo.");
                }

                const validada = await validateImageFile(form.get("arquivo"));
                const id = randomUUID();
                const storageKey = imageStorageKey(id, validada.mime);
                const storage = getImageStorage();

                await storage.put(storageKey, validada.bytes, validada.mime);

                try {
                        const asset = await createImageAsset(prisma, {
                                id,
                                ownerId,
                                storageKey,
                                mime: validada.mime,
                                width: validada.width,
                                height: validada.height,
                                byteSize: validada.byteSize,
                        });

                        return json(
                                {
                                        imagem: {
                                                id: asset.id,
                                                mime: asset.mime,
                                                width: asset.width,
                                                height: asset.height,
                                                byteSize: asset.byteSize,
                                        },
                                },
                                201
                        );
                } catch (error) {
                        // Sem a linha no banco a imagem fica orfa; apagar o objeto e
                        // melhor que deixar bytes sem dono no bucket.
                        await storage.delete(storageKey).catch(() => undefined);
                        throw error;
                }
        } catch (error) {
                return falha(error);
        }
}
