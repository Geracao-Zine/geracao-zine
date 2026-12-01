import { prisma } from "../../../../lib/prisma.ts";
import { json } from "../../../../lib/http.ts";
import { logError } from "../../../../lib/log.ts";
import { perfilPublico } from "../../../../lib/perfil/repo.ts";
import { ZineError, ownerIdFromSession } from "../../../../lib/zines/index.ts";

function falha(error: unknown): Response {
	if (error instanceof ZineError) {
		return json({ error: error.code, message: error.message }, error.status);
	}

	logError("Falha na API de autores:", error);

	return json({ error: "falha_interna" }, 500);
}

type Contexto = { params: Promise<{ id: string }> };

/**
 * Perfil publico de um autor, por uuid ou por `@handle`.
 *
 * Sem sessao tambem responde: o perfil e a vitrine de quem publica. A sessao
 * serve para tres coisas — marcar `favorited` nos zines, incluir os rascunhos
 * do dono e dizer se o perfil e de quem esta pedindo (`eu`).
 *
 * Token invalido continua sendo erro, e nao visitante: engolir isso faria um
 * cookie forjado passar despercebido.
 */
export async function GET(request: Request, contexto: Contexto): Promise<Response> {
	try {
		const { id } = await contexto.params;
		const viewerId = await ownerIdFromSession(request, { exigirAceite: false }).catch((error: unknown) => {
			if (error instanceof ZineError && error.code === "nao_autenticado") {
				return null;
			}

			throw error;
		});

		const { perfil, eu } = await perfilPublico(prisma, id, viewerId);

		return json({ autor: perfil, eu }, 200);
	} catch (error) {
		return falha(error);
	}
}
