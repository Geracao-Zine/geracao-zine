import { prisma } from "../../../../lib/prisma.ts";
import { isSameOrigin, json } from "../../../../lib/http.ts";
import { logError } from "../../../../lib/log.ts";
import { perfilPatchFrom } from "../../../../lib/perfil/input.ts";
import { editarPerfilProprio, perfilProprio } from "../../../../lib/perfil/repo.ts";
import { ZineError, ownerIdFromSession } from "../../../../lib/zines/index.ts";

function falha(error: unknown): Response {
	if (error instanceof ZineError) {
		return json({ error: error.code, message: error.message }, error.status);
	}

	logError("Falha na API do perfil proprio:", error);

	return json({ error: "falha_interna" }, 500);
}

/**
 * Perfil de quem esta logado, com os campos que so o dono ve (email, handle e
 * o interruptor de perfil publico).
 *
 * Nao existe `[id]` nesta rota de proposito. O endereco de edicao e sempre
 * "eu": aceitar um id aqui seria abrir a porta para editar o perfil alheio.
 */
export async function GET(request: Request): Promise<Response> {
	try {
		// Ler o proprio perfil nao escreve nada: a conta pendente precisa
		// enxergar a tela atras do modal de aceite.
		const userId = await ownerIdFromSession(request, { exigirAceite: false });

		return json({ autor: await perfilProprio(prisma, userId), eu: true }, 200);
	} catch (error) {
		return falha(error);
	}
}

/**
 * Edita o perfil do dono da sessao.
 *
 * `PATCH` e nao `PUT`: o formulario pode mandar so o campo que mudou, e campo
 * ausente significa "nao mexer". `null` limpa.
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

	try {
		const userId = await ownerIdFromSession(request);
		const patch = perfilPatchFrom(body);

		return json({ autor: await editarPerfilProprio(prisma, userId, patch) }, 200);
	} catch (error) {
		return falha(error);
	}
}
