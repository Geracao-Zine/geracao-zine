import { prisma } from "../../../lib/prisma.ts";
import { isSameOrigin, json } from "../../../lib/http.ts";
import { logError } from "../../../lib/log.ts";
import { requestIsSecure, withoutSessionCookie } from "../../../lib/session.ts";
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

                return withoutSessionCookie(json({ ok: true }, 200), requestIsSecure(request));
        } catch (error) {
                return falha(error);
        }
}

/**
 * Exclui a conta de forma logica, inativando os zines em cascata.
 *
 * Nada e apagado do banco: a conta e os zines ganham `deletedAt`, saem das
 * consultas publicas e recusam escrita. A exclusao e diferente da pausa porque
 * o login nao a desfaz; so uma recuperacao administrativa pode restaurar.
 */
export async function DELETE(request: Request): Promise<Response> {
        if (!isSameOrigin(request)) {
                return json({ error: "origem_invalida" }, 403);
        }

        try {
                const userId = await ownerIdFromSession(request);
                const agora = new Date();

                await prisma.$transaction([
                        prisma.user.update({
                                where: { id: userId },
                                data: { deletedAt: agora, deactivatedAt: agora },
                        }),
                        prisma.zine.updateMany({
                                where: { ownerId: userId, deletedAt: null },
                                data: { deletedAt: agora },
                        }),
                ]);

                return withoutSessionCookie(json({ ok: true }, 200), requestIsSecure(request));
        } catch (error) {
                return falha(error);
        }
}
