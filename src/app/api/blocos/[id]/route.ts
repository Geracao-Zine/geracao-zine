import { prisma } from "../../../../lib/prisma.ts";
import { isSameOrigin, json } from "../../../../lib/http.ts";
import { logError } from "../../../../lib/log.ts";
import { ZineError, ownerIdFromSession } from "../../../../lib/zines/index.ts";
import { deleteSavedBlock } from "../../../../lib/blocos/index.ts";

function falha(error: unknown): Response {
	if (error instanceof ZineError) {
		return json({ error: error.code, message: error.message }, error.status);
	}

	logError("Falha ao apagar bloco salvo:", error);

	return json({ error: "falha_interna" }, 500);
}

type Contexto = { params: Promise<{ id: string }> };

export async function DELETE(
	request: Request,
	contexto: Contexto
): Promise<Response> {
	if (!isSameOrigin(request)) {
		return json({ error: "origem_invalida" }, 403);
	}

	try {
		const ownerId = await ownerIdFromSession(request);
		const { id } = await contexto.params;

		await deleteSavedBlock(prisma, ownerId, id);

		return new Response(null, { status: 204 });
	} catch (error) {
		return falha(error);
	}
}
