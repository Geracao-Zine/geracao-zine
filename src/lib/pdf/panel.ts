import type { PDFFont } from "pdf-lib";
import type { ImageBlock } from "../../domain/image-block.ts";
import type { PageImage } from "../../domain/image.ts";
import type { QrBlock } from "../../domain/qr-block.ts";
import type { PageFields } from "../../domain/page.ts";
import { DEFAULT_TEXT_BLOCK_SIZE } from "../../domain/text-block.ts";
import {
        DEFAULT_PAGE_BACKGROUND,
        pageBackgroundOrNull,
} from "../../domain/page-color.ts";
import type { ShapeBlock } from "../../domain/shape-block.ts";
import type { TextBlock } from "../../domain/text-block.ts";
import { wrapText } from "../wrap-text.ts";
import { fitBody } from "./fit-body.ts";
import type { BodyMetrics } from "./fit-body.ts";
import { coverImageRect, imageBoxFor, imageRect } from "./image-layout.ts";
import type { ImageBox } from "./image-layout.ts";
import { imageBlockRect } from "./image-block.ts";
import { qrBlockRect } from "./qr-block.ts";
import type {
	PanelElement,
	PanelImageElement,
	PanelLayout,
	PanelRole,
	PanelRuleElement,
	PanelTextElement,
} from "./panel-elements.ts";
import { orderedPanelElements } from "./panel-elements.ts";
import { shapeBlockRect } from "../shape-geometry.ts";
import { layoutTextBlock } from "./text-block.ts";
import {
	A4_CONTENT_WIDTH,
	COVER_IMAGE_OVERLAY_COLOR,
	COVER_IMAGE_OVERLAY_OPACITY,
	PANEL_HEIGHT,
	POEM_BLANK_LINE_RATIO,
	POEM_BODY_COLOR,
	POEM_BODY_MAX_SIZE,
	POEM_BODY_MIN_SIZE,
	POEM_CONTINUATION_LABEL,
	POEM_DATE_COLOR,
	POEM_DATE_LINE_HEIGHT,
	POEM_DATE_SIZE,
	POEM_DIVIDER_COLOR,
	POEM_DIVIDER_THICKNESS,
	POEM_GAP_AFTER_DATE,
	POEM_GAP_AFTER_HEADER,
	POEM_GAP_AFTER_IMAGE,
	POEM_GAP_AFTER_SUBTITLE,
	POEM_GAP_AFTER_TITLE,
	POEM_LINE_HEIGHT_RATIO,
	POEM_PAGE_NUMBER_BAND,
	POEM_SUBTITLE_LINE_HEIGHT,
	POEM_SUBTITLE_SIZE,
	POEM_TITLE_LINE_HEIGHT,
	POEM_TITLE_SIZE,
} from "./layout.ts";

export type {
	PanelElement,
	PanelImageElement,
	PanelLayout,
	PanelRect,
	PanelRole,
	PanelRuleContent,
	PanelRuleElement,
	PanelTextContent,
	PanelTextElement,
	PanelTextLine,
	TextAlign,
} from "./panel-elements.ts";

export type PanelFonts = {
	title: PDFFont;
	subtitle: PDFFont;
	date: PDFFont;
	body: PDFFont;
};

/** Uma linha ja medida, posicionada em relacao ao topo do painel. */
export type PanelRun = {
	role: PanelRole;
	text: string;
	size: number;
	/** Distancia do topo do painel ate a linha de base. */
	baseline: number;
	color: number;
};

export type PanelBox = {
	/** Distancia do topo do painel ate o topo da caixa de texto. */
	top: number;
	height: number;
};

export type PanelPageLayout = {
	runs: PanelRun[];
	box: PanelBox;
	/** Falso na pagina sem cabecalho: nada separa a caixa do topo. */
	header: boolean;
	/**
	 * Distancia do topo do painel ate a divisoria do cabecalho, ou null
	 * quando nao ha cabecalho. Preview e PDF desenham na mesma altura.
	 */
	divider: number | null;
	/** Corpo escolhido para o texto principal, igual em todas as paginas. */
	bodySize: number;
	/** Distancia da borda do painel ate a caixa de conteudo, em pontos. */
	inset: number;
	/**
	 * Retangulo da imagem, medido do canto superior esquerdo do painel, ou
	 * null quando a pagina nao tem imagem. Preview e PDF desenham daqui,
	 * para a tela nao divergir da impressao. O `assetId` aponta os bytes no
	 * store em memoria.
	 */
	image: PanelImage | null;
	/**
	 * Caixa onde a imagem pode aparecer: o painel menos a margem, com a
	 * altura da faixa reservada. O recorte usa esta caixa, senao a imagem
	 * ampliada invadiria o texto.
	 */
	imageBox: ImageBox | null;
};

	/** Retangulo de desenho da imagem mais o `assetId` que resolve os bytes. */
	export type PanelImage = { x: number; y: number; width: number; height: number; assetId: string };

type Block = {
	role: PanelRole;
	size: number;
	lineHeight: number;
	color: number;
	gapAfter: number;
	lines: string[];
};

type RelativeLine = {
	text: string;
	/** Distancia do topo da caixa de conteudo ate a linha de base. */
	baseline: number;
};

type PlacedBlock = {
	role: PanelRole;
	size: number;
	color: number;
	top: number;
	height: number;
	lines: RelativeLine[];
};

/**
 * Diagrama uma pagina do zine como elementos posicionados.
 *
 * Titulo, subtitulo e data so entram quando tem conteudo: um campo vazio nao
 * reserva altura e a caixa do texto comeca mais acima. O texto principal usa o
 * maior corpo que cabe na caixa (bissecao entre o minimo legivel e o maximo),
 * com entrelinha proporcional; se nem o minimo couber, segue em pagina de
 * continuacao identificada, sem perder linha.
 */
export function layoutPanelElements(
	page: PageFields & {
		blocks?: TextBlock[];
		shapes?: ShapeBlock[];
		imageBlocks?: ImageBlock[];
		qrBlocks?: QrBlock[];
		background?: string;
	},
	fonts: PanelFonts,
	panelHeight: number = PANEL_HEIGHT,
	width: number = A4_CONTENT_WIDTH,
	inset = 0,
	image: PageImage | null = null,
	/**
	 * Reserva a faixa do rodape para o numero da pagina.
	 *
	 * A faixa e aberta no layout porque reservar espaco muda quantas paginas o
	 * texto ocupa; o numero em si so entra depois, em `numberPages`, quando a
	 * ordem de leitura ja e conhecida. A altura nao depende do valor, entao o
	 * corpo medido aqui continua valido.
	 */
	pageNumbers = false
): PanelLayout[] {
	const shapes = page.shapes ?? [];
	const imageBlocks = page.imageBlocks ?? [];
	const qrBlocks = page.qrBlocks ?? [];
	const cor = pageBackgroundOrNull(page.background);
	const background =
		cor && cor !== DEFAULT_PAGE_BACKGROUND ? cor : undefined;
	const comFundo = (layout: PanelLayout): PanelLayout =>
		background ? { ...layout, background } : layout;

	if ((page.blocks && page.blocks.length > 0) || imageBlocks.length > 0) {
		const layout = layoutBlockPage(
			page.blocks ?? [],
			shapes,
			imageBlocks,
			qrBlocks,
			fonts,
			width,
			panelHeight,
			inset
		);

		return [comFundo(pageNumbers ? { ...layout, pageNumbers: POEM_PAGE_NUMBER_BAND } : layout)];
	}

	const contentWidth = Math.max(1, width - inset * 2);
	const contentHeight = Math.max(1, panelHeight - inset * 2);
	// O rodape e reservado antes de medir o texto: o numero ocupa a faixa de
	// baixo, entao o corpo precisa saber disso para nao descer ate ele.
	const footer = pageNumbers ? POEM_PAGE_NUMBER_BAND : 0;
	const textArea = contentHeight - footer;
	// A imagem reserva uma faixa no topo e o texto fica com o resto. Sem
	// imagem a faixa nao existe e o layout e exatamente o de antes.
	const imageBox: ImageBox = imageBoxFor(width, panelHeight, inset, pageNumbers);
	const band = imageBand(image, imageBox);
	// A faixa reservada e a caixa, nao o retangulo ampliado: a imagem pode
	// crescer e ser recortada, mas o texto nao pode descer junto.
	const textTop = band ? imageBox.height + POEM_GAP_AFTER_IMAGE : 0;
	const textHeight = textArea - textTop;
	const header = headerBlocks(page, fonts, contentWidth);
	const placed = placeHeader(header);
	const metrics = bodyMetrics(page.body, fonts.body, contentWidth, textHeight - placed.cursor);
	const layouts: PanelLayout[] = [];
	let remaining = metrics.lines;
	let blocks = header;

	let first = true;

	do {
		// A imagem pertence ao painel, nao a continuacao: aparece uma vez,
		// na primeira pagina, e as continuacoes usam a altura inteira.
		const offset = first ? textTop : 0;
		const pageHeight = (first ? textHeight : contentHeight) - footer;
		const pageHeader = placeHeader(blocks);
		const body = fitBodyLines(remaining, pageHeader.cursor, pageHeight, metrics);
		const divider = pageHeader.runs.length > 0
			? pageHeader.cursor - POEM_GAP_AFTER_HEADER / 2
			: null;
		const elements: PanelElement[] = [];
		let z = 0;

		// A imagem sai primeiro: se as duas areas encostarem, o texto fica por
		// cima, como no preview.
		if (first && band) {
			elements.push({
				type: "image",
				rect: {
					x: inset + band.x,
					y: inset + band.y,
					width: band.width,
					height: band.height,
				},
				clip: {
					x: inset,
					y: inset,
					width: imageBox.width,
					height: imageBox.height,
				},
				content: { assetId: band.assetId },
				z: z++,
			});
		}

		if (divider !== null) {
			elements.push({
				type: "rule",
				rect: {
					x: inset,
					y: inset + offset + divider - POEM_DIVIDER_THICKNESS / 2,
					width: contentWidth,
					height: POEM_DIVIDER_THICKNESS,
				},
				content: {
					color: POEM_DIVIDER_COLOR,
					thickness: POEM_DIVIDER_THICKNESS,
				},
				z: z++,
			});
		}

		for (const block of pageHeader.blocks) {
			elements.push({
				type: "text",
				rect: {
					x: inset,
					y: inset + offset + block.top,
					width: contentWidth,
					height: block.height,
				},
				content: {
					role: block.role,
					size: block.size,
					color: block.color,
					align: "left",
					lines: block.lines.map((line) => ({
						text: line.text,
						x: inset,
						baseline: line.baseline + inset + offset,
					})),
				},
				z: z++,
			});
		}

		elements.push({
			type: "text",
			rect: {
				x: inset,
				y: inset + offset + pageHeader.cursor,
				width: contentWidth,
				height: pageHeight - pageHeader.cursor,
			},
			content: {
				role: "body",
				size: metrics.size,
				color: POEM_BODY_COLOR,
				align: "left",
				lines: body.lines.map((line) => ({
					text: line.text,
					x: inset,
					baseline: line.baseline + inset + offset,
				})),
			},
			z: z++,
		});
		layouts.push(comFundo({ width, height: panelHeight, inset, elements, pageNumbers: footer || undefined }));
		remaining = body.overflow;
		blocks = continuationBlocks();
		first = false;
	} while (remaining.length > 0);

	if (shapes.length > 0 || qrBlocks.length > 0) {
		const first = layouts[0];
		const baseZ =
			first.elements.reduce((max, element) => Math.max(max, element.z), -1) + 1;

		first.elements.push(...shapeElements(shapes, width, panelHeight, baseZ));
		first.elements.push(
			...qrBlocks.map((block, index) => ({
				...qrBlockRect(block, width, panelHeight),
				z: baseZ + shapes.length + index,
			}))
		);
	}

	return layouts;
}

/**
 * Diagrama a capa com a imagem de fundo opcional.
 *
 * Sem imagem o layout e exatamente o da capa de texto. Com imagem, ela cobre o
 * painel inteiro e um veu claro entra entre a foto e o texto, para o titulo
 * continuar legivel tanto sobre foto clara quanto escura.
 */
export function layoutCoverPanel(
        page: PageFields & { background?: string },
        fonts: PanelFonts,
        panelHeight: number = PANEL_HEIGHT,
        width: number = A4_CONTENT_WIDTH,
        inset = 0,
        image: PageImage | null = null
): PanelLayout {
        const [base] = layoutPanelElements(
                { ...page, body: "" },
                fonts,
                panelHeight,
                width,
                inset,
                null,
                false
        );

        if (!image) {
                return base;
        }

        const rect = coverImageRect(image, { width, height: panelHeight });

        if (!rect) {
                return base;
        }

        const elements: PanelElement[] = [
                {
                        type: "image",
                        rect,
                        clip: { x: 0, y: 0, width, height: panelHeight },
                        fullBleed: true,
                        content: { assetId: image.assetId },
                        z: 0,
                },
                ...base.elements.map((element) => ({ ...element, z: element.z + 1 })),
        ];

        return {
                ...base,
                elements,
                overlay: {
                        color: COVER_IMAGE_OVERLAY_COLOR,
                        opacity: COVER_IMAGE_OVERLAY_OPACITY,
                },
        };
}

function shapeElements(
        shapes: ShapeBlock[],
        width: number,
        height: number,
        baseZ?: number
): PanelElement[] {
        return shapes.map((shape, index) => ({
                type: "shape" as const,
                id: shape.id,
                shape: shape.kind,
                rect: shapeBlockRect(shape, width, height),
                content: { color: shape.color, thickness: shape.thickness },
                locked: shape.locked,
                z: baseZ === undefined ? shape.z : baseZ + index,
        }));
}

/**
 * Diagrama uma pagina composta por blocos posicionados.
 *
 * Os blocos mandam no layout: os campos algoritmicos ficam de fora, inclusive
 * o texto principal. Um corpo vazio mantem o contrato antigo de `PanelPageLayout`
 * sem desenhar nada.
 */
function layoutBlockPage(
	blocks: TextBlock[],
	shapes: ShapeBlock[],
	imageBlocks: ImageBlock[],
	qrBlocks: QrBlock[],
	fonts: PanelFonts,
	width: number,
	height: number,
	inset: number
): PanelLayout {
	const elements: PanelElement[] = blocks.map((block, index) =>
		layoutTextBlock(
			block,
			block.kind === "title" ? fonts.title : fonts.body,
			width,
			height,
			block.z ?? index
		)
	);

	elements.push(...shapeElements(shapes, width, height));

	elements.push(
		...imageBlocks
			.map((block) => imageBlockRect(block, width, height))
			.filter((element): element is PanelImageElement => element !== null)
	);

	elements.push(...qrBlocks.map((block) => qrBlockRect(block, width, height)));

	if (!elements.some((element) => element.type === "text" && element.content.role === "body")) {
		elements.push({
			type: "text",
			rect: { x: inset, y: inset, width: Math.max(1, width - inset * 2), height: 0 },
			content: {
				role: "body",
				size: DEFAULT_TEXT_BLOCK_SIZE,
				color: POEM_BODY_COLOR,
				align: "left",
				lines: [],
			},
			z: elements.reduce((max, element) => Math.max(max, element.z), -1) + 1,
		});
	}

	return { width, height, inset, elements };
}

/** Converte a representacao posicionada para o contrato do preview e do PDF. */
export function toPanelPageLayout(
	layout: PanelLayout,
	inset = layout.inset ?? 0
): PanelPageLayout {
	const ordered = orderedPanelElements(layout);
	const runs: PanelRun[] = [];

	for (const element of ordered) {
		if (element.type !== "text") {
			continue;
		}

		for (const line of element.content.lines) {
			if (line.text === "") {
				continue;
			}

			runs.push({
				role: element.content.role,
				text: line.text,
				size: element.content.size,
				baseline: line.baseline - inset,
				color: element.content.color,
			});
		}
	}

	const body = ordered.find(
		(element): element is PanelTextElement =>
			element.type === "text" && element.content.role === "body"
	);

	if (!body) {
		throw new Error("PanelLayout sem elemento de corpo");
	}

	const rule = ordered.find(
		(element): element is PanelRuleElement => element.type === "rule"
	);

	const imagem = ordered.find(
		(element): element is PanelImageElement => element.type === "image"
	);

	return {
		runs,
		box: { top: body.rect.y - inset, height: body.rect.height },
		header: ordered.some(
			(element) =>
				element.type === "text" &&
				element.content.role !== "body" &&
				// O rodape fica no pe, nao no topo: contar o numero como cabecalho
				// mudaria o contrato de quem le `header` para decidir o recuo.
				element.content.role !== "page-number" &&
				element.content.lines.length > 0
		),
		divider: rule ? rule.rect.y - inset + rule.rect.height / 2 : null,
		bodySize: body.content.size,
		inset,
		image: imagem
			? {
				x: imagem.rect.x - inset,
				y: imagem.rect.y - inset,
				width: imagem.rect.width,
				height: imagem.rect.height,
				assetId: imagem.content.assetId,
			}
			: null,
		imageBox: imagem
			? { width: imagem.clip.width, height: imagem.clip.height }
			: null,
	};
}

/**
 * Diagrama uma pagina e devolve o contrato historico consumido pelo preview e
 * pelo PDF. A representacao posicionada fica disponivel em
 * `layoutPanelElements`.
 */
export function layoutPanel(
	page: PageFields,
	fonts: PanelFonts,
	panelHeight: number = PANEL_HEIGHT,
	width: number = A4_CONTENT_WIDTH,
	inset = 0,
	image: PageImage | null = null,
	pageNumbers = false
): PanelPageLayout[] {
	return layoutPanelElements(page, fonts, panelHeight, width, inset, image, pageNumbers).map((layout) =>
		toPanelPageLayout(layout, inset)
	);
}

/**
 * Faixa reservada para a imagem no topo do painel, ou null quando nao ha
 * imagem desenhavel.
 *
 * A altura vem do painel, nao do tamanho do arquivo: assim o texto comeca no
 * mesmo lugar com ou sem imagem, e o autor nao ve o corpo da fonte mudar ao
 * trocar de foto.
 */
function imageBand(image: PageImage | null, box: ImageBox): PanelImage | null {
	if (!image) {
		return null;
	}

	const rect = imageRect(image, box);

	return rect ? { ...rect, assetId: image.assetId } : null;
}

function bodyMetrics(
	text: string,
	font: PDFFont,
	width: number,
	height: number
): BodyMetrics {
	return fitBody({
		text,
		font,
		width,
		height,
		minSize: POEM_BODY_MIN_SIZE,
		maxSize: POEM_BODY_MAX_SIZE,
		lineHeightRatio: POEM_LINE_HEIGHT_RATIO,
		blankLineRatio: POEM_BLANK_LINE_RATIO,
	});
}

function headerBlocks(page: PageFields, fonts: PanelFonts, width: number): Block[] {
	const blocks: Block[] = [];

	if (page.title.trim()) {
		blocks.push({
			role: "title",
			size: POEM_TITLE_SIZE,
			lineHeight: POEM_TITLE_LINE_HEIGHT,
			color: 0,
			gapAfter: POEM_GAP_AFTER_TITLE,
			lines: wrapText(page.title, fonts.title, POEM_TITLE_SIZE, width),
		});
	}

	if (page.subtitle.trim()) {
		blocks.push({
			role: "subtitle",
			size: POEM_SUBTITLE_SIZE,
			lineHeight: POEM_SUBTITLE_LINE_HEIGHT,
			color: 0,
			gapAfter: POEM_GAP_AFTER_SUBTITLE,
			lines: wrapText(page.subtitle, fonts.subtitle, POEM_SUBTITLE_SIZE, width),
		});
	}

	if (page.date.trim()) {
		blocks.push({
			role: "date",
			size: POEM_DATE_SIZE,
			lineHeight: POEM_DATE_LINE_HEIGHT,
			color: POEM_DATE_COLOR,
			gapAfter: POEM_GAP_AFTER_DATE,
			lines: wrapText(page.date, fonts.date, POEM_DATE_SIZE, width),
		});
	}

	if (blocks.length > 0) {
		blocks[blocks.length - 1].gapAfter = POEM_GAP_AFTER_HEADER;
	}

	return blocks;
}

function continuationBlocks(): Block[] {
	return [
		{
			role: "label",
			size: POEM_SUBTITLE_SIZE,
			lineHeight: POEM_SUBTITLE_LINE_HEIGHT,
			color: POEM_DATE_COLOR,
			gapAfter: POEM_GAP_AFTER_HEADER,
			lines: [POEM_CONTINUATION_LABEL],
		},
	];
}

function placeHeader(blocks: Block[]): {
	runs: PanelRun[];
	cursor: number;
	blocks: PlacedBlock[];
} {
	const runs: PanelRun[] = [];
	const placed: PlacedBlock[] = [];
	let cursor = 0;

	for (const block of blocks) {
		const top = cursor;
		const lines: RelativeLine[] = [];

		for (const line of block.lines) {
			const baseline = cursor + block.size;
			runs.push({
				role: block.role,
				text: line,
				size: block.size,
				baseline,
				color: block.color,
			});
			lines.push({ text: line, baseline });
			cursor += block.lineHeight;
		}

		placed.push({
			role: block.role,
			size: block.size,
			color: block.color,
			top,
			height: cursor - top,
			lines,
		});
		cursor += block.gapAfter;
	}

	return { runs, cursor, blocks: placed };
}

function fitBodyLines(
	lines: string[],
	cursor: number,
	panelHeight: number,
	metrics: BodyMetrics
): { runs: PanelRun[]; lines: RelativeLine[]; overflow: string[] } {
	const runs: PanelRun[] = [];
	const placed: RelativeLine[] = [];
	let y = cursor;

	for (let index = 0; index < lines.length; index += 1) {
		const line = lines[index];
		const advance = line === "" ? metrics.blankLineHeight : metrics.lineHeight;

		if (y + advance > panelHeight) {
			// Area menor que uma linha: sem consumir ao menos uma
			// linha aqui, a pagina de continuacao repetiria a mesma
			// lista para sempre.
			if (runs.length === 0) {
				if (line !== "") {
					runs.push({
						role: "body",
						text: line,
						size: metrics.size,
						baseline: y + metrics.size,
						color: POEM_BODY_COLOR,
					});
				}

				placed.push({ text: line, baseline: y + metrics.size });
				return { runs, lines: placed, overflow: lines.slice(index + 1) };
			}

			return { runs, lines: placed, overflow: lines.slice(index) };
		}

		if (line !== "") {
			runs.push({
				role: "body",
				text: line,
				size: metrics.size,
				baseline: y + metrics.size,
				color: POEM_BODY_COLOR,
			});
		}

		placed.push({ text: line, baseline: y + metrics.size });
		y += advance;
	}

	return { runs, lines: placed, overflow: [] };
}
