import type { ShapeBlock } from "./shape-block.ts";
import { nextShapeBlockId, shapeBlocksFrom } from "./shape-block.ts";
import type { TextBlock } from "./text-block.ts";
import { nextTextBlockId, textBlocksFrom } from "./text-block.ts";

export const SAVED_BLOCK_VERSION = 1;
export const SAVED_BLOCK_NAME_MAX_LENGTH = 80;

/**
 * Conjunto de elementos posicionados guardado na biblioteca da conta.
 *
 * O conteudo e independente da pagina de origem: ao inserir, os ids sao
 * recriados para nao colidirem com o zine de destino.
 */
export type SavedBlockContent = {
	version: number;
	blocks: TextBlock[];
	shapes: ShapeBlock[];
};

export type SavedBlockInsertion = {
	blocks: TextBlock[];
	shapes: ShapeBlock[];
};

function contentFrom(
	blocks: TextBlock[],
	shapes: ShapeBlock[]
): SavedBlockContent | null {
	if (blocks.length === 0 && shapes.length === 0) {
		return null;
	}

	return { version: SAVED_BLOCK_VERSION, blocks, shapes };
}

/** Prepara os elementos de uma pagina para virarem um bloco salvo. */
export function savedBlockContentFromPage(
	blocks: TextBlock[] | undefined,
	shapes: ShapeBlock[] | undefined
): SavedBlockContent | null {
	return contentFrom(textBlocksFrom(blocks), shapeBlocksFrom(shapes));
}

/** Reconstroi o conteudo vindo da API; versao ou formato invalido e recusado. */
export function savedBlockContentFrom(value: unknown): SavedBlockContent | null {
	if (!value || typeof value !== "object" || Array.isArray(value)) {
		return null;
	}

	const source = value as Record<string, unknown>;

	if (
		source.version !== undefined &&
		source.version !== SAVED_BLOCK_VERSION
	) {
		return null;
	}

	return contentFrom(textBlocksFrom(source.blocks), shapeBlocksFrom(source.shapes));
}

/**
 * Insere o conjunto numa pagina sem tocar no conteudo salvo.
 *
 * Os ids nascem de novo e o `z` continua acima de tudo o que ja existe, entao
 * inserir duas vezes o mesmo bloco nao cria elementos sobrepostos na mesma
 * camada nem ids duplicados.
 */
export function insertSavedBlock(
	content: SavedBlockContent,
	blocks: TextBlock[],
	shapes: ShapeBlock[]
): SavedBlockInsertion {
	const nextBlocks = [...blocks];
	const nextShapes = [...shapes];
	const baseZ =
		Math.max(
			...nextBlocks.map((block) => block.z),
			...nextShapes.map((shape) => shape.z),
			-1
		) + 1;
	const ordered = [
		...content.blocks.map((block, index) => ({
			type: "text" as const,
			id: block.id,
			z: block.z,
			index,
		})),
		...content.shapes.map((shape, index) => ({
			type: "shape" as const,
			id: shape.id,
			z: shape.z,
			index,
		})),
	].sort((a, b) => a.z - b.z || a.index - b.index);
	const zById = new Map<string, number>();

	ordered.forEach((item, index) => {
		zById.set(`${item.type}:${item.id}`, baseZ + index);
	});

	content.blocks.forEach((block) => {
		const id = nextTextBlockId(nextBlocks);
		const created = {
			...block,
			id,
			z: zById.get(`text:${block.id}`) ?? baseZ,
		};

		nextBlocks.push(created);
	});

	content.shapes.forEach((shape) => {
		const id = nextShapeBlockId(nextShapes);
		const created = {
			...shape,
			id,
			z: zById.get(`shape:${shape.id}`) ?? baseZ,
		};

		nextShapes.push(created);
	});

	return { blocks: nextBlocks, shapes: nextShapes };
}
