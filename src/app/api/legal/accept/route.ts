import { prisma } from "../../../../lib/prisma.ts";
import { toPublicUser } from "../../../../lib/auth/users.ts";
import { isSameOrigin, json } from "../../../../lib/http.ts";
import { PRIVACY_VERSION, TERMS_VERSION } from "../../../../lib/legal.ts";
import { logError } from "../../../../lib/log.ts";
import { readSessionCookie, verifySessionToken } from "../../../../lib/session.ts";

export async function POST(request: Request): Promise<Response> {
        if (!isSameOrigin(request)) {
                return json({ error: "origem_invalida" }, 403);
        }

        const token = readSessionCookie(request);

        if (!token) {
                return json({ error: "nao_autenticado" }, 401);
        }

        const session = await verifySessionToken(token);

        if (!session) {
                return json({ error: "sessao_invalida" }, 401);
        }

        try {
                const existente = await prisma.user.findUnique({ where: { id: session.userId } });

                if (!existente) {
                        return json({ error: "usuario_nao_encontrado" }, 401);
                }

                const agora = new Date();
                const user = await prisma.user.update({
                        where: { id: session.userId },
                        data: {
                                termsAcceptedAt: agora,
                                termsVersion: TERMS_VERSION,
                                privacyAcceptedAt: agora,
                                privacyVersion: PRIVACY_VERSION,
                        },
                });

                return json({ user: toPublicUser(user) }, 200);
        } catch (error) {
                logError("Falha ao registrar aceite legal:", error);

                return json({ error: "falha_ao_aceitar" }, 500);
        }
}
