import type { SavedBlockContent } from "../../domain/index.ts";
import {
	SAVED_BLOCK_NAME_MAX_LENGTH,
	savedBlockContentFrom,
} from "../../domain/index.ts";
import { ZineError } from "../zines/errors.ts";

export type NewSavedBlock = {
	name: string;
	content: SavedBlockContent;
};

function asRecord(value: unknown): Record<string, unknown> | null {
	return typeof value === "object" && value !== null && !Array.isArray(value)
		? (value as Record<string, unknown>)
		: null;
}

function nameFrom(value: unknown): string {
	if (typeof value !== "string") {
		throw new ZineError("nome_ausente", 400);
	}

	const name = value.trim();

	if (name.length === 0) {
		throw new ZineError("nome_ausente", 400);
	}

	if (name.length > SAVED_BLOCK_NAME_MAX_LENGTH) {
		throw new ZineError("nome_longo", 400);
	}

	return name;
}

export function newSavedBlockFrom(body: unknown): NewSavedBlock {
	const record = asRecord(body);

	if (!record) {
		throw new ZineError("corpo_invalido", 400);
	}

	const content = savedBlockContentFrom(record.content);

	if (!content) {
		throw new ZineError("conteudo_invalido", 400);
	}

	return { name: nameFrom(record.name), content };
}
