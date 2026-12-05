import type { ImageBlock } from "./image-block.ts";
import type { PageFields } from "./page.ts";
import type { QrBlock } from "./qr-block.ts";
import { EMPTY_PAGE_FIELDS } from "./page.ts";
import type { ShapeBlock } from "./shape-block.ts";
import type { TextBlock } from "./text-block.ts";

export type CoverPage = {
	id: string;
	kind: "cover";
};

/**
 * Uma pagina do zine (o painel diagramado) com os quatro campos do modelo.
 * Titulo, subtitulo e data sao opcionais; o texto principal e obrigatorio.
 */
export type PoemPage = PageFields & {
	id: string;
	kind: "poem";
	/** Blocos posicionados; ausentes usam o layout algoritmico. */
	blocks?: TextBlock[];
	/** Formas posicionadas por cima do layout da pagina. */
	shapes?: ShapeBlock[];
	/** Imagens posicionadas no canvas livre. */
	imageBlocks?: ImageBlock[];
	/** Arquivos e links posicionados no canvas livre. */
	qrBlocks?: QrBlock[];
	/** Sobrescreve a cor de fundo do zine; ausente herda a global. */
	background?: string;
};

export type ZinePage = CoverPage | PoemPage;

export type ZineDoc = {
	pages: ZinePage[];
	sequence: number;
};

export const COVER_PAGE_ID = "cover";

function emptyPoemPage(id: string): PoemPage {
	return { id, kind: "poem", ...EMPTY_PAGE_FIELDS };
}

export function createDoc(): ZineDoc {
	return {
		pages: [{ id: COVER_PAGE_ID, kind: "cover" }, emptyPoemPage("page-1")],
		sequence: 1,
	};
}

/**
 * Move uma poesia uma posicao para cima (-1) ou para baixo (1).
 *
 * A capa nunca se move: a troca acontece entre posicoes ocupadas por poemas,
 * entao a capa continua no lugar mesmo quando ha outras paginas entre ela e a
 * poesia movida.
 */
export function movePage(
	doc: ZineDoc,
	id: string,
	direction: -1 | 1
): ZineDoc {
	const poems = poemPages(doc);
	const from = poems.findIndex((page) => page.id === id);

	if (from === -1) {
		return doc;
	}

	const to = from + direction;

	if (to < 0 || to >= poems.length) {
		return doc;
	}

	const fromIndex = doc.pages.indexOf(poems[from]);
	const toIndex = doc.pages.indexOf(poems[to]);
	const pages = [...doc.pages];

	pages[fromIndex] = poems[to];
	pages[toIndex] = poems[from];

	return { ...doc, pages };
}

export function addPage(doc: ZineDoc): ZineDoc {
	const sequence = doc.sequence + 1;

	return {
		pages: [...doc.pages, emptyPoemPage(`page-${sequence}`)],
		sequence,
	};
}

export function removePage(doc: ZineDoc, id: string): ZineDoc {
	const target = doc.pages.find((page) => page.id === id);

	if (!target || target.kind === "cover") {
		return doc;
	}

	return {
		...doc,
		pages: doc.pages.filter((page) => page.id !== id),
	};
}

export function setPoemField(
	doc: ZineDoc,
	id: string,
	field: keyof PageFields,
	value: string
): ZineDoc {
	return {
		...doc,
		pages: doc.pages.map((page) => {
			if (page.id !== id || page.kind !== "poem") {
				return page;
			}

			return { ...page, [field]: value };
		}),
	};
}

/** Substitui os blocos posicionados de uma pagina; lista vazia remove o campo. */
export function setPoemBlocks(
	doc: ZineDoc,
	id: string,
	blocks: TextBlock[]
): ZineDoc {
	return {
		...doc,
		pages: doc.pages.map((page) => {
			if (page.id !== id || page.kind !== "poem") {
				return page;
			}

			if (blocks.length === 0) {
				const rest = { ...page };

				delete rest.blocks;

				return rest;
			}

			return { ...page, blocks };
		}),
	};
}

/** Substitui as formas posicionadas de uma pagina; lista vazia remove o campo. */
export function setPoemShapes(
        doc: ZineDoc,
        id: string,
        shapes: ShapeBlock[]
): ZineDoc {
        return {
                ...doc,
                pages: doc.pages.map((page) => {
                        if (page.id !== id || page.kind !== "poem") {
                                return page;
                        }

                        if (shapes.length === 0) {
                                const rest = { ...page };

                                delete rest.shapes;

                                return rest;
                        }

                        return { ...page, shapes };
                }),
        };
}

/** Substitui as imagens posicionadas de uma pagina; lista vazia remove o campo. */
export function setPoemImageBlocks(
        doc: ZineDoc,
        id: string,
        imageBlocks: ImageBlock[]
): ZineDoc {
        return {
                ...doc,
                pages: doc.pages.map((page) => {
                        if (page.id !== id || page.kind !== "poem") {
                                return page;
                        }

                        if (imageBlocks.length === 0) {
                                const rest = { ...page };

                                delete rest.imageBlocks;

                                return rest;
                        }

                        return { ...page, imageBlocks };
                }),
        };
}

/** Substitui os arquivos posicionados de uma pagina; lista vazia remove o campo. */
export function setPoemQrBlocks(
        doc: ZineDoc,
        id: string,
        qrBlocks: QrBlock[]
): ZineDoc {
        return {
                ...doc,
                pages: doc.pages.map((page) => {
                        if (page.id !== id || page.kind !== "poem") {
                                return page;
                        }

                        if (qrBlocks.length === 0) {
                                const rest = { ...page };

                                delete rest.qrBlocks;

                                return rest;
                        }

                        return { ...page, qrBlocks };
                }),
        };
}

/** Define a cor propria da pagina; ausente volta a herdar a cor do zine. */
export function setPoemBackground(
	doc: ZineDoc,
	id: string,
	background: string | null
): ZineDoc {
	return {
		...doc,
		pages: doc.pages.map((page) => {
			if (page.id !== id || page.kind !== "poem") {
				return page;
			}

			if (background === null) {
				const rest = { ...page };

				delete rest.background;

				return rest;
			}

			return { ...page, background };
		}),
	};
}

export function coverOf(doc: ZineDoc): CoverPage | undefined {
	return doc.pages.find((page): page is CoverPage => page.kind === "cover");
}

export function poemPages(doc: ZineDoc): PoemPage[] {
	return doc.pages.filter((page): page is PoemPage => page.kind === "poem");
}

export function positionOf(doc: ZineDoc, id: string): number {
	return poemPages(doc).findIndex((poem) => poem.id === id) + 1;
}
