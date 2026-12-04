import { prisma } from "../../../lib/prisma.ts";
import { isSameOrigin, json } from "../../../lib/http.ts";
import { logError } from "../../../lib/log.ts";
import { ZineError, ownerIdFromSession } from "../../../lib/zines/index.ts";
import {
	createSavedBlock,
	listSavedBlocks,
	newSavedBlockFrom,
} from "../../../lib/blocos/index.ts";

function falha(error: unknown): Response {
	if (error instanceof ZineError) {
		return json({ error: error.code, message: error.message }, error.status);
	}

	logError("Falha na API de blocos salvos:", error);

	return json({ error: "falha_interna" }, 500);
}

export async function GET(request: Request): Promise<Response> {
	try {
		const ownerId = await ownerIdFromSession(request);

		return json({ blocos: await listSavedBlocks(prisma, ownerId) }, 200);
	} catch (error) {
		return falha(error);
	}
}

export async function POST(request: Request): Promise<Response> {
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
		const ownerId = await ownerIdFromSession(request);
		const novo = newSavedBlockFrom(body);

		return json({ bloco: await createSavedBlock(prisma, ownerId, novo) }, 201);
	} catch (error) {
		return falha(error);
	}
}
