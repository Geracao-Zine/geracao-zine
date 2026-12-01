import { prisma } from "../../../../../lib/prisma.ts";
import { isSameOrigin, json } from "../../../../../lib/http.ts";
import { logError } from "../../../../../lib/log.ts";
import { followUser, unfollowUser } from "../../../../../lib/perfil/follows.ts";
import { ZineError, ownerIdFromSession } from "../../../../../lib/zines/index.ts";

function falha(error: unknown): Response {
        if (error instanceof ZineError) {
                return json({ error: error.code, message: error.message }, error.status);
        }

        logError("Falha ao seguir autor:", error);

        return json({ error: "falha_interna" }, 500);
}

type Contexto = { params: Promise<{ id: string }> };

async function idDoPedido(contexto: Contexto): Promise<string> {
        const { id } = await contexto.params;

        return id;
}

/** Seguir e idempotente: repetir o pedido devolve o mesmo estado. */
export async function POST(request: Request, contexto: Contexto): Promise<Response> {
        if (!isSameOrigin(request)) {
                return json({ error: "origem_invalida" }, 403);
        }

        try {
                const userId = await ownerIdFromSession(request);
                const id = await idDoPedido(contexto);

                return json(await followUser(prisma, userId, id), 200);
        } catch (error) {
                return falha(error);
        }
}

/** Deixar de seguir tambem e idempotente. */
export async function DELETE(request: Request, contexto: Contexto): Promise<Response> {
        if (!isSameOrigin(request)) {
                return json({ error: "origem_invalida" }, 403);
        }

        try {
                const userId = await ownerIdFromSession(request);
                const id = await idDoPedido(contexto);

                return json(await unfollowUser(prisma, userId, id), 200);
        } catch (error) {
                return falha(error);
        }
}
