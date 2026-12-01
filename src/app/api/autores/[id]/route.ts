import { prisma } from "../../../../lib/prisma.ts";
import { json } from "../../../../lib/http.ts";
import { logError } from "../../../../lib/log.ts";
import { ZineError, getPublicProfile, ownerIdFromSession } from "../../../../lib/zines/index.ts";

function falha(error: unknown): Response {
        if (error instanceof ZineError) {
                return json({ error: error.code, message: error.message }, error.status);
        }

        logError("Falha na API de autores:", error);

        return json({ error: "falha_interna" }, 500);
}

type Contexto = { params: Promise<{ id: string }> };

/**
 * Perfil publico de um autor.
 *
 * Sem sessao tambem responde: o perfil e a vitrine de quem publica. A sessao so
 * serve para duas coisas — marcar `favorited` nos zines e dizer se o perfil e de
 * quem esta pedindo (`eu`), que e o que autoriza a tela a oferecer "Editar".
 *
 * Token invalido continua sendo erro, e nao visitante: engolir isso faria um
 * cookie forjado passar despercebido.
 */
export async function GET(request: Request, contexto: Contexto): Promise<Response> {
        try {
                const { id } = await contexto.params;
                const viewerId = await ownerIdFromSession(request).catch((error: unknown) => {
                        if (error instanceof ZineError && error.code === "nao_autenticado") {
                                return null;
                        }

                        throw error;
                });

                const perfil = await getPublicProfile(prisma, id, viewerId);

                return json({ autor: perfil, eu: viewerId !== null && viewerId === perfil.id }, 200);
        } catch (error) {
                return falha(error);
        }
}
