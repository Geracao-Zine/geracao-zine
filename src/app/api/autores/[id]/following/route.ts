import { prisma } from "../../../../../lib/prisma.ts";
import { json } from "../../../../../lib/http.ts";
import { logError } from "../../../../../lib/log.ts";
import { listConnections } from "../../../../../lib/perfil/follows.ts";
import { ZineError, ownerIdFromSession } from "../../../../../lib/zines/index.ts";

function falha(error: unknown): Response {
        if (error instanceof ZineError) {
                return json({ error: error.code, message: error.message }, error.status);
        }

        logError("Falha ao listar conexoes do autor:", error);

        return json({ error: "falha_interna" }, 500);
}

type Contexto = { params: Promise<{ id: string }> };

/** Lista publica; a sessao e opcional e so serve para liberar links de perfis desligados. */
export async function GET(request: Request, contexto: Contexto): Promise<Response> {
        try {
                const { id } = await contexto.params;
                const viewerId = await ownerIdFromSession(request, { exigirAceite: false }).catch((error: unknown) => {
                        if (error instanceof ZineError && error.code === "nao_autenticado") {
                                return null;
                        }

                        throw error;
                });

                return json({ conexoes: await listConnections(prisma, id, "following", viewerId) }, 200);
        } catch (error) {
                return falha(error);
        }
}
