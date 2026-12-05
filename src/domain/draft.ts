import type { Cover } from "./cover.ts";
import { isCoverComplete } from "./cover.ts";
import type { ZineFormat } from "./format.ts";
import { DEFAULT_FORMAT, formatFrom, poemCapacity } from "./format.ts";
import type { PrintMode } from "./print.ts";
import {
	DEFAULT_FOLD_GUIDE,
	DEFAULT_MARKS,
	DEFAULT_PAGE_NUMBERS,
	DEFAULT_PRINT_MODE,
	DEFAULT_SAFETY_MARGIN_MM,
	foldGuideFrom,
	marksFrom,
	pageNumbersFrom,
	printModeFrom,
	safetyMarginFrom,
} from "./print.ts";
import type { PageImage } from "./image.ts";
import { imageAltFrom, pageImagesFrom } from "./image.ts";
import type { PageFields } from "./page.ts";
import { pageFieldsFrom } from "./page.ts";
import {
	DEFAULT_PAGE_BACKGROUND,
	pageBackgroundFrom,
	pageBackgroundOrNull,
} from "./page-color.ts";
import type { PoemPage, ZineDoc } from "./zine.ts";
import { imageBlocksFrom } from "./image-block.ts";
import { qrBlocksFrom, qrUrlFrom } from "./qr-block.ts";
import { shapeBlocksFrom } from "./shape-block.ts";
import type { TextBlock } from "./text-block.ts";
import { textBlockHasText, textBlocksFrom } from "./text-block.ts";
import { COVER_PAGE_ID, createDoc, poemPages } from "./zine.ts";
import { resolveFontId } from "../lib/fonts.ts";
import {
	A4_CONTENT_WIDTH,
	PANEL_HEIGHT,
	POEM_LINE_HEIGHT_RATIO,
	mmToPt,
} from "../lib/pdf/layout.ts";
import { panelSize, templateFor } from "../lib/pdf/templates.ts";
import type { TextMeasurer } from "../lib/wrap-text.ts";
import { wrapText } from "../lib/wrap-text.ts";

export type ZineStep = "cover" | "poems" | "review" | "print";

export type StepOption = {
	id: ZineStep;
	label: string;
	description: string;
};

export const STEPS: StepOption[] = [
	{
		id: "cover",
		label: "Capa e autoria",
		description: "Título, nome do autor e fontes.",
	},
	{
		id: "poems",
		label: "Poesias",
		description: "Adicione, edite e ordene os textos.",
	},
	{
		id: "review",
		label: "Revisão",
		description: "Confira o conteúdo e as pendências.",
	},
	{
		id: "print",
		label: "Dobra e impressão",
		description: "Escolha a dobra e baixe o PDF.",
	},
];

export const DEFAULT_STEP: ZineStep = "cover";

export const DRAFT_VERSION = 3;

/** Versao do schema de layout guardado dentro do rascunho. */
export const LAYOUT_VERSION = 1;

/** Paineis do minizine depois da capa, que ocupa a pagina 1. */
export const MINIZINE_POEM_SLOTS = poemCapacity("mini-zine") ?? 0;

export type ZineDraft = {
	version: number;
	/** Versao do schema de layout; layouts desconhecidos caem no template. */
	layoutVersion: number;
	step: ZineStep;
	cover: Cover;
	doc: ZineDoc;
	format: ZineFormat;
	printMode: PrintMode;
	/** Marcas de corte e dobra nas bordas da folha. */
	marks: boolean;
	/** Margem de seguranca dentro de cada painel, em milimetros. */
	safetyMargin: number;
	/** Pagina final com o passo a passo de dobra e montagem. */
	foldGuide: boolean;
	/** Numero da pagina impresso no pe de cada painel. */
	pageNumbers: boolean;
	/** Cor de fundo padrao do zine; cada pagina pode sobrescrever. */
	background: string;
	/**
	 * Texto alternativo por pagina (`cover` ou id do poema).
	 *
	 * Continua no rascunho como fallback de quem ainda nao tem imagem: a
	 * descricao e reaproveitada quando a pagina recebe uma imagem nova.
	 */
	imageDescriptions: Record<string, string>;
	/**
	 * Imagens da capa e das poesias, indexadas pelo id da pagina.
	 *
	 * Guarda so a referencia do `ImageAsset` e a geometria; os bytes ficam no
	 * storage de objetos. Por isso a imagem sobrevive a recarregar a pagina e a
	 * trocar de dispositivo.
	 */
	images: Record<string, PageImage>;
};

export type DraftIssue = {
	id: string;
	message: string;
	severity: "warning" | "error";
	step: ZineStep;
};

/** Medidor de texto suficiente para detectar estouro sem carregar o PDF. */
export type DraftTextMeasurer = TextMeasurer;

export type DraftLayoutContext = {
	/** Tamanho do painel; ausente usa o template da dobra atual. */
	panel?: { width: number; height: number };
	/** Margem de seguranca em pontos; ausente converte `draft.safetyMargin`. */
	inset?: number;
	/** Fontes reais para medir o texto; sem elas so a area segura e checada. */
	fonts?: {
		title: DraftTextMeasurer;
		body: DraftTextMeasurer;
	};
};

type DraftRect = { x: number; y: number; width: number; height: number };
type DraftPanel = { width: number; height: number };

const RECT_EPSILON = 1e-6;

function panelForFormat(format: ZineFormat): DraftPanel {
	const template = templateFor(format);

	return template
		? panelSize(template)
		: { width: A4_CONTENT_WIDTH, height: PANEL_HEIGHT };
}

function outsideSafety(rect: DraftRect, panel: DraftPanel, inset: number): boolean {
	return (
		rect.x < inset - RECT_EPSILON ||
		rect.y < inset - RECT_EPSILON ||
		rect.x + rect.width > panel.width - inset + RECT_EPSILON ||
		rect.y + rect.height > panel.height - inset + RECT_EPSILON
	);
}

function textOverflows(
	block: TextBlock,
	panel: DraftPanel,
	fonts: NonNullable<DraftLayoutContext["fonts"]>
): boolean {
	if (!textBlockHasText(block)) {
		return false;
	}

	// A diagramacao recorta o bloco no painel; a medicao precisa da mesma
	// largura e altura para nao acusar estouro que a impressao nao tera.
	const width = Math.min(Math.max(block.width, 1), Math.max(panel.width, 1));
	const height = Math.min(Math.max(block.height, 1), Math.max(panel.height, 1));
	const font = block.kind === "title" ? fonts.title : fonts.body;
	const lines = wrapText(block.text, font, block.size, width);
	const lineHeight = block.size * POEM_LINE_HEIGHT_RATIO;

	return lines.length * lineHeight > height + RECT_EPSILON;
}

export type StepStatus = "done" | "pending" | "blocked";

export function createDraft(): ZineDraft {
	return {
		version: DRAFT_VERSION,
		layoutVersion: LAYOUT_VERSION,
		step: DEFAULT_STEP,
		cover: {
			title: "",
			author: "",
			titleFont: "geistSans",
			authorFont: "geistMono",
			date: "",
		},
		doc: createDoc(),
		format: DEFAULT_FORMAT,
		printMode: DEFAULT_PRINT_MODE,
		marks: DEFAULT_MARKS,
		safetyMargin: DEFAULT_SAFETY_MARGIN_MM,
		foldGuide: DEFAULT_FOLD_GUIDE,
		pageNumbers: DEFAULT_PAGE_NUMBERS,
		background: DEFAULT_PAGE_BACKGROUND,
		imageDescriptions: {},
		images: {},
	};
}

export function stepIndex(step: ZineStep): number {
	return STEPS.findIndex((option) => option.id === step);
}

export function isZineStep(value: unknown): value is ZineStep {
	return STEPS.some((option) => option.id === value);
}

function text(value: unknown): string {
	return typeof value === "string" ? value : "";
}

/**
 * Le o JSON salvo e aplica as migracoes de schema antes de validar.
 *
 * O mesmo caminho atende `localStorage` e `Zine.content`: um JSON antigo nao
 * precisa de tratamento especial em cada tela. `null` continua sendo entrada
 * invalida, e nao rascunho vazio.
 */
export function migrateDraft(raw: string | null): Record<string, unknown> | null {
	if (!raw) {
		return null;
	}

	let data: unknown;

	try {
		data = JSON.parse(raw);
	} catch {
		return null;
	}

	if (!data || typeof data !== "object" || Array.isArray(data)) {
		return null;
	}

	return migrateDraftSource(data as Record<string, unknown>);
}

function versionFrom(value: unknown): number {
	return typeof value === "number" && Number.isInteger(value) && value >= 1
		? value
		: 1;
}

/**
 * Migra o rascunho ate a versao atual sem tocar no conteudo escrito.
 *
 * A versao 1 precedeu o layout posicionado; os blocos que ja existirem nela
 * sao legado valido. A versao 2 passa a declarar `layoutVersion` para que um
 * layout de schema futuro possa ser recusado sem perder o texto. A versao 3
 * passa a guardar as imagens no proprio rascunho; rascunhos anteriores caem no
 * mapa vazio e continuam abrindo.
 */
function migrateDraftSource(
	source: Record<string, unknown>
): Record<string, unknown> {
	if (versionFrom(source.version) >= DRAFT_VERSION) {
		return source;
	}

	return {
		...source,
		version: DRAFT_VERSION,
		layoutVersion: source.layoutVersion ?? LAYOUT_VERSION,
	};
}

/**
 * Reconstroi um rascunho a partir do JSON salvo.
 *
 * O conteudo vem de `localStorage`, que pode ter sido editado ou ficado de uma
 * versao anterior. Cada campo e validado isoladamente e, quando algo nao serve,
 * cai no padrao: melhor perder um campo do que descartar o rascunho inteiro.
 */
export function parseDraft(raw: string | null): ZineDraft | null {
	const source = migrateDraft(raw);

	if (!source) {
		return null;
	}

	const coverSource =
		source.cover && typeof source.cover === "object"
			? (source.cover as Record<string, unknown>)
			: {};
	const docSource =
		source.doc && typeof source.doc === "object"
			? (source.doc as Record<string, unknown>)
			: {};

	const fallback = createDraft();
	const layoutVersion = layoutVersionFrom(source.layoutVersion);

	return {
		version: DRAFT_VERSION,
		layoutVersion: LAYOUT_VERSION,
		step: isZineStep(source.step) ? source.step : DEFAULT_STEP,
		format: formatFrom(source.format),
		printMode: printModeFrom(source.printMode),
		marks: marksFrom(source.marks),
		safetyMargin: safetyMarginFrom(source.safetyMargin),
		foldGuide: foldGuideFrom(source.foldGuide),
		pageNumbers: pageNumbersFrom(source.pageNumbers),
		background: pageBackgroundFrom(source.background),
		imageDescriptions: imageDescriptionsFrom(source.imageDescriptions),
		images: pageImagesFrom(source.images),
		cover: {
			title: text(coverSource.title),
			author: text(coverSource.author),
			titleFont: resolveFontId(text(coverSource.titleFont)),
			authorFont: resolveFontId(text(coverSource.authorFont)),
			date: text(coverSource.date),
		},
		doc: parseDoc(
			docSource,
			fallback.doc,
			layoutVersion !== null && layoutVersion <= LAYOUT_VERSION
		),
	};
}

function layoutVersionFrom(value: unknown): number | null {
	if (value === undefined) {
		// Rascunhos anteriores a `layoutVersion` ja podiam ter blocos.
		return LAYOUT_VERSION;
	}

	return typeof value === "number" && Number.isInteger(value) && value >= 1
		? value
		: null;
}

function imageDescriptionsFrom(value: unknown): Record<string, string> {
	if (!value || typeof value !== "object" || Array.isArray(value)) {
		return {};
	}

	const entries: [string, string][] = [];

	for (const [id, description] of Object.entries(value as Record<string, unknown>)) {
		if (!id.trim() || typeof description !== "string") {
			continue;
		}

		entries.push([id, imageAltFrom(description)]);
	}

	return Object.fromEntries(entries);
}

function parseDoc(
	source: Record<string, unknown>,
	fallback: ZineDoc,
	keepLayout: boolean
): ZineDoc {
	if (!Array.isArray(source.pages)) {
		return fallback;
	}

	const poems: PoemPage[] = [];
	let highest = 0;

	for (const entry of source.pages) {
		if (!entry || typeof entry !== "object") {
			continue;
		}

		const page = entry as Record<string, unknown>;

		if (page.kind !== "poem") {
			continue;
		}

		const id = text(page.id) || `page-${poems.length + 1}`;

		if (poems.some((poem) => poem.id === id)) {
			continue;
		}

		const fields: PageFields = pageFieldsFrom(page);
		const blocks = keepLayout ? textBlocksFrom(page.blocks) : [];
		const shapes = keepLayout ? shapeBlocksFrom(page.shapes) : [];
		const imageBlocks = keepLayout ? imageBlocksFrom(page.imageBlocks) : [];
		const qrBlocks = keepLayout ? qrBlocksFrom(page.qrBlocks) : [];
		const background = pageBackgroundOrNull(page.background);
		const poem: PoemPage = { id, kind: "poem", ...fields };

		if (blocks.length > 0) {
			poem.blocks = blocks;
		}

		if (shapes.length > 0) {
			poem.shapes = shapes;
		}

		if (imageBlocks.length > 0) {
			poem.imageBlocks = imageBlocks;
		}

		if (qrBlocks.length > 0) {
			poem.qrBlocks = qrBlocks;
		}

		if (background) {
			poem.background = background;
		}

		poems.push(poem);

		const numero = Number(id.replace(/^page-/, ""));
		if (Number.isFinite(numero) && numero > highest) {
			highest = numero;
		}
	}

	const pages = [{ id: COVER_PAGE_ID, kind: "cover" } as const, ...poems];

	return {
		pages,
		sequence: Math.max(highest, poems.length),
	};
}

export function serializeDraft(draft: ZineDraft): string {
	return JSON.stringify(draft);
}

function pageHasText(poem: PoemPage): boolean {
	return poem.body.trim().length > 0 || (poem.blocks ?? []).some(textBlockHasText);
}

function pageHasTitle(poem: PoemPage): boolean {
	return (
		poem.title.trim().length > 0 ||
		(poem.blocks ?? []).some(
			(block) => block.kind === "title" && textBlockHasText(block)
		)
	);
}

export function hasPoemContent(draft: ZineDraft): boolean {
	return poemPages(draft.doc).some(pageHasText);
}

/**
 * Ha o que levar de um navegador para a conta?
 *
 * Conta o texto escrito e o titulo, que e o que a pessoa perderia ao trocar de
 * aparelho. Autoria sozinha nao conta: e um campo que se preenche em segundos.
 */
export function draftTemConteudo(draft: ZineDraft): boolean {
        return (
                hasPoemContent(draft) ||
                draft.cover.title.trim().length > 0 ||
                Object.keys(draft.images).length > 0
        );
}

/**
 * Quando oferecer a migracao do rascunho local para a conta.
 *
 * `contaGravada` e a confirmacao de que a conta ja tem o texto: sem ela, aceitar
 * a oferta apagaria o unico exemplar. `respondida` fecha a oferta para quem ja
 * escolheu, e `tinhaRascunhoLocal` restringe o caso a quem escreveu antes de
 * entrar — para quem ja estava logado a conta sempre teve o texto.
 */
export function deveOfertarMigracao(opcoes: {
        tinhaRascunhoLocal: boolean;
        autenticado: boolean;
        contaGravada: boolean;
        /** Decisao ja tomada neste navegador; `null` quando ainda nao houve oferta. */
        decisao: "aceito" | "recusado" | null;
}): boolean {
        return (
                opcoes.tinhaRascunhoLocal &&
                opcoes.autenticado &&
                opcoes.contaGravada &&
                opcoes.decisao === null
        );
}

export function draftIssues(
	draft: ZineDraft,
	images: Record<string, PageImage> = draft.images,
	layout: DraftLayoutContext = {}
): DraftIssue[] {
	const issues: DraftIssue[] = [];
	const poems = poemPages(draft.doc);
	const panel = layout.panel ?? panelForFormat(draft.format);
	const inset = layout.inset ?? mmToPt(draft.safetyMargin);

	if (!draft.cover.title.trim()) {
		issues.push({
			id: "cover-title",
			message: "Capa sem título",
			severity: "error",
			step: "cover",
		});
	}

	if (!draft.cover.author.trim()) {
		issues.push({
			id: "cover-author",
			message: "Capa sem autoria",
			severity: "error",
			step: "cover",
		});
	}

	if (poems.length === 0) {
		issues.push({
			id: "no-poems",
			message: "Nenhuma poesia cadastrada",
			severity: "error",
			step: "poems",
		});
	}

	const untitled = poems.filter((poem) => !pageHasTitle(poem)).length;

	if (untitled > 0) {
		issues.push({
			id: "untitled-poems",
			message:
				untitled === 1
					? "1 poesia sem título"
					: `${untitled} poesias sem título`,
			severity: "warning",
			step: "poems",
		});
	}

	const empty = poems.filter((poem) => !pageHasText(poem)).length;

	if (empty > 0) {
		issues.push({
			id: "empty-pages",
			message: empty === 1 ? "1 página vazia" : `${empty} páginas vazias`,
			severity: "warning",
			step: "poems",
		});
	}

	const coverImage = images[COVER_PAGE_ID];

	if (coverImage && !coverImage.alt?.trim()) {
		issues.push({
			id: "cover-image-alt",
			message: "Imagem de capa sem descrição",
			severity: "warning",
			step: "cover",
		});
	}

	poems.forEach((poem, index) => {
		const image = images[poem.id];

		if (!image || image.alt?.trim()) {
			return;
		}

		issues.push({
			id: `poem-image-alt-${poem.id}`,
			message: `Imagem da poesia ${index + 1} sem descrição`,
			severity: "warning",
			step: "poems",
		});
	});

	if (poems.length > 0 && !hasPoemContent(draft)) {
		issues.push({
			id: "no-text",
			message: "Nenhum texto escrito",
			severity: "error",
			step: "poems",
		});
	}

	// As dobras de folha unica tem numero fixo de paineis: a capa ocupa a
	// pagina 1 e o excedente nao sai no PDF. Avisar aqui evita o autor
	// descobrir so na impressao.
	const capacity = poemCapacity(draft.format);
	const excedente = capacity === null ? 0 : poems.length - capacity;

	if (excedente > 0) {
		issues.push({
			id: "format-overflow",
			message:
				excedente === 1
					? `Esta dobra comporta ${capacity} poesias: 1 ficara de fora`
					: `Esta dobra comporta ${capacity} poesias: ${excedente} ficarao de fora`,
			severity: "warning",
			step: "print",
		});
	}

	const fonts = layout.fonts;

	poems.forEach((poem, index) => {
		const blocks = poem.blocks ?? [];
		const shapes = poem.shapes ?? [];
		const qrBlocks = poem.qrBlocks ?? [];
		const fora = [
			...blocks.filter((block) => outsideSafety(block, panel, inset)),
			...shapes.filter((shape) => outsideSafety(shape, panel, inset)),
			...qrBlocks.filter((block) => outsideSafety(block, panel, inset)),
		].length;

		if (fora > 0) {
			issues.push({
				id: `poem-safety-${poem.id}`,
				message:
					fora === 1
						? `1 elemento fora da margem de segurança na poesia ${index + 1}`
						: `${fora} elementos fora da margem de segurança na poesia ${index + 1}`,
				severity: "warning",
				step: "poems",
			});
		}

		const semLink = qrBlocks.filter((block) => !qrUrlFrom(block.url)).length;

		if (semLink > 0) {
			issues.push({
				id: `poem-qr-link-${poem.id}`,
				message:
					semLink === 1
						? `1 arquivo sem link válido na poesia ${index + 1}`
						: `${semLink} arquivos sem link válido na poesia ${index + 1}`,
				severity: "warning",
				step: "poems",
			});
		}

		if (!fonts) {
			return;
		}

		const estourando = blocks.filter((block) =>
			textOverflows(block, panel, fonts)
		).length;

		if (estourando > 0) {
			issues.push({
				id: `poem-text-overflow-${poem.id}`,
				message:
					estourando === 1
						? `1 bloco com texto estourando na poesia ${index + 1}`
						: `${estourando} blocos com texto estourando na poesia ${index + 1}`,
				severity: "warning",
				step: "poems",
			});
		}
	});

	return issues;
}

/** Conteudo minimo: capa completa e pelo menos uma poesia com texto. */
export function isDraftDiagrammable(draft: ZineDraft): boolean {
	return isCoverComplete(draft.cover) && hasPoemContent(draft);
}

export function canEnterStep(draft: ZineDraft, step: ZineStep): boolean {
	if (step === "print") {
		return isDraftDiagrammable(draft);
	}

	return true;
}

export function stepStatus(
	draft: ZineDraft,
	step: ZineStep,
	images: Record<string, PageImage> = draft.images,
	layout: DraftLayoutContext = {}
): StepStatus {
	const issues = draftIssues(draft, images, layout);

	if (step === "print") {
		if (!isDraftDiagrammable(draft)) {
			return "blocked";
		}

		return issues.length > 0 ? "pending" : "done";
	}

	if (step === "review") {
		if (issues.some((issue) => issue.severity === "error")) {
			return "blocked";
		}

		return issues.length > 0 ? "pending" : "done";
	}

	const doPasso = issues.filter((issue) => issue.step === step);

	if (doPasso.some((issue) => issue.severity === "error")) {
		return "blocked";
	}

	return doPasso.length > 0 ? "pending" : "done";
}
