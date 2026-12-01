import { prisma } from "../../../lib/prisma.ts";
import { isSameOrigin, json } from "../../../lib/http.ts";
import { logError } from "../../../lib/log.ts";
import { withoutSessionCookie } from "../../../lib/session.ts";
import { ZineError, ownerIdFromSession } from "../../../lib/zines/index.ts";

function falha(error: unknown): Response {
        if (error instanceof ZineError) {
                return json({ error: error.code, message: error.message }, error.status);
        }

        logError("Falha na API de conta:", error);

        return json({ error: "falha_interna" }, 500);
}

/**
 * Pausa a conta do dono da sessao.
 *
 * O corpo pede uma acao explicita para que um PATCH vazio ou com outro campo
 * nao inative a conta por acidente. O cookie e limpo na resposta: as outras
 * sessoes abertas tambem param de valer porque `ownerIdFromSession` confere
 * `deactivatedAt` no banco.
 */
export async function PATCH(request: Request): Promise<Response> {
        if (!isSameOrigin(request)) {
                return json({ error: "origem_invalida" }, 403);
        }

        let body: unknown;

        try {
                body = await request.json();
        } catch {
                return json({ error: "json_invalido" }, 400);
        }

        const acao = typeof body === "object" && body !== null ? (body as { acao?: unknown }).acao : undefined;

        if (acao !== "inativar") {
                return json({ error: "acao_invalida" }, 400);
        }

        try {
                const userId = await ownerIdFromSession(request);

                await prisma.user.update({
                        where: { id: userId },
                        data: { deactivatedAt: new Date() },
                });

                return withoutSessionCookie(json({ ok: true }, 200));
        } catch (error) {
                return falha(error);
        }
}

/** Exclui a conta e tudo que pertence a ela. A confirmacao fica no cliente. */
export async function DELETE(request: Request): Promise<Response> {
        if (!isSameOrigin(request)) {
                return json({ error: "origem_invalida" }, 403);
        }

        try {
                const userId = await ownerIdFromSession(request);

                // Zines, favoritos e relacoes de seguir usam ON DELETE CASCADE.
                await prisma.user.delete({ where: { id: userId } });

                return withoutSessionCookie(json({ ok: true }, 200));
        } catch (error) {
                return falha(error);
        }
}
