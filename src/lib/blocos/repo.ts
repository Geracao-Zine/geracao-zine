import type { PrismaClient } from "../../generated/prisma/client.ts";
import type { SavedBlockModel } from "../../generated/prisma/models/SavedBlock.ts";
import { savedBlockContentFrom } from "../../domain/index.ts";
import { ZineError } from "../zines/errors.ts";
import type { NewSavedBlock } from "./input.ts";
import type { SavedBlock } from "./types.ts";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function assertUuid(id: string): void {
	if (!UUID.test(id)) {
		throw new ZineError("bloco_nao_encontrado", 404);
	}
}

function toSavedBlock(row: SavedBlockModel): SavedBlock | null {
	const content = savedBlockContentFrom(row.content);

	if (!content) {
		return null;
	}

	return {
		id: row.id,
		name: row.name,
		content,
		createdAt: row.createdAt.toISOString(),
		updatedAt: row.updatedAt.toISOString(),
	};
}

export async function listSavedBlocks(
	db: PrismaClient,
	ownerId: string
): Promise<SavedBlock[]> {
	const rows = await db.savedBlock.findMany({
		where: { ownerId },
		orderBy: { createdAt: "desc" },
	});

	return rows
		.map(toSavedBlock)
		.filter((bloco): bloco is SavedBlock => bloco !== null);
}

export async function createSavedBlock(
	db: PrismaClient,
	ownerId: string,
	dados: NewSavedBlock
): Promise<SavedBlock> {
	const row = await db.savedBlock.create({
		data: {
			ownerId,
			name: dados.name,
			content: dados.content,
			contentVersion: dados.content.version,
		},
	});
	const bloco = toSavedBlock(row);

	if (!bloco) {
		throw new ZineError("conteudo_invalido", 400);
	}

	return bloco;
}

/** Apaga so o bloco do dono da sessao; id alheio responde como inexistente. */
export async function deleteSavedBlock(
	db: PrismaClient,
	ownerId: string,
	id: string
): Promise<void> {
	assertUuid(id);

	const resultado = await db.savedBlock.deleteMany({ where: { id, ownerId } });

	if (resultado.count === 0) {
		throw new ZineError("bloco_nao_encontrado", 404);
	}
}
