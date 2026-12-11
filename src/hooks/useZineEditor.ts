"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
	Cover,
	DraftIssue,
	DraftLayoutContext,
	PageField,
	PoemPage,
	StepStatus,
	ZineDoc,
	ZineDraft,
	PrintMode,
	ZineFormat,
	ZineStep,
	ShapeBlock,
	ShapeBlockPatch,
	ShapeKind,
	TextBlock,
	TextBlockKind,
} from "@/domain";
import {
	COVER_PAGE_ID,
	STEPS,
	addImageBlock,
	addQrBlock,
	addShapeBlock,
	addPage,
	addTextBlock as appendTextBlock,
	canEnterStep,
	createDraft,
	draftIssues,
	draftTemConteudo,
	formatIsoDate,
	isDraftDiagrammable,
	isFormatAvailable,
	isZineStep,
	moveImageBlockLayer,
	movePage,
	moveQrBlockLayer,
	moveTextBlockLayer,
	nextTextBlockZ,
	poemPages,
	removeImageBlock,
	removeQrBlock,
	removeShapeBlock,
	removePage,
	pageBackgroundFrom,
	removeTextBlock,
	setPoemBackground,
	setPoemBlocks,
	setPoemField,
	setPoemImageBlocks,
	setPoemQrBlocks,
	setPoemShapes,
	updateImageBlock,
	updateQrBlock,
	updateShapeBlock,
	updateTextBlock,
	toggleImageBlockLock,
	toggleQrBlockLock,
	toggleTextBlockLock,
	safetyMarginFrom,
	stepIndex,
	stepStatus,
} from "@/domain";
import {
	browserStorage,
	clearDraft,
	decisaoDeMigracao,
	limparDecisao,
	loadDraft,
	saveDraft,
} from "@/lib/draft-storage";
import { downloadBlob } from "@/lib/download";
import { zineFileName } from "@/lib/zine-file-name";
import { loadImageBytesFor } from "@/lib/image-store";
import { enviarImagem } from "@/lib/imagens/client";
import {
	mensagemLimiteImagens,
	podeAdicionarImagem,
	printPixelsFor,
} from "@/lib/imagens/limits";
import { imageBoxFor } from "@/lib/image-adjust";
import type { ImageBlock, ImageBlockPatch, PageImage, QrBlock, QrBlockPatch } from "@/domain";
import { imageAltFrom, pageImageFrom } from "@/domain";
import type { ZinePdfInput } from "@/lib/pdf";
import {
	forcedPrintMode,
	generateZinePdf,
	mmToPt,
	templateFor,
	templateInicialFor,
} from "@/lib/pdf";
import { loadPanelFonts, previewPanelFor } from "@/lib/preview";
import type { PanelFonts } from "@/lib/preview";
import type { FontId } from "@/lib/fonts";
import { LOCAL_SAVE_MS, debounce } from "@/lib/debounce";
import { useMigrarRascunho } from "@/hooks/useMigrarRascunho";
import { useSalvarNaConta } from "@/hooks/useSalvarNaConta";
import type { DecisaoMigracao } from "@/lib/draft-storage";
import { draftDoZine, obterZine } from "@/lib/zines/client";
import type { Migracao } from "@/hooks/useMigrarRascunho";
import type { SalvarNaConta } from "@/hooks/useSalvarNaConta";
import { useSession } from "@/hooks/useSession";
import { toast } from "@/components/Aviso";

export type ZineEditor = {
	/** Falso enquanto o rascunho salvo ainda nao foi lido do navegador. */
	ready: boolean;
	step: ZineStep;
	stepNumber: number;
	totalSteps: number;
	goToStep: (step: ZineStep) => void;
	nextStep: () => void;
	previousStep: () => void;
	cover: Cover;
	setCoverField: (field: keyof Cover, value: string) => void;
	doc: ZineDoc;
	poems: PoemPage[];
	/** Data ISO (yyyy-mm-dd). Vazia remove a data da capa. */
	date: string;
	setDate: (date: string) => void;
	/** Data em pt-BR, ou vazio quando a capa nao tem data. */
	formattedDate: string;
	format: ZineFormat;
	setFormat: (format: ZineFormat) => void;
	/** Modo efetivo do PDF; nas dobras fixas ignora a escolha do autor. */
	printMode: PrintMode;
	/** Verdadeiro quando a dobra obriga simplex ou duplex. */
	printModeLocked: boolean;
	setPrintMode: (mode: PrintMode) => void;
	/** Marcas de corte e dobra no PDF. */
	marks: boolean;
	setMarks: (marks: boolean) => void;
	/** Margem de seguranca dentro dos paineis, em milimetros. */
	safetyMargin: number;
	setSafetyMargin: (mm: number) => void;
	/** A mesma margem em pontos, para o preview medir igual ao PDF. */
	safetyMarginPt: number;
	/** Pagina final com o passo a passo de dobra e montagem. */
	foldGuide: boolean;
	setFoldGuide: (foldGuide: boolean) => void;
	/** Numero da pagina no pe de cada painel do PDF. */
	pageNumbers: boolean;
	setPageNumbers: (pageNumbers: boolean) => void;
	/** Cor de fundo padrao do zine. */
	background: string;
	setBackground: (background: string) => void;
	setPoemBackground: (id: string, background: string) => void;
	clearPoemBackground: (id: string) => void;
	changeField: (id: string, field: PageField, value: string) => void;
	/** Imagem de cada poema, persistida no rascunho e no storage. */
	images: Record<string, PageImage>;
	/** Imagem de fundo da capa, persistida como as demais. */
	coverImage: PageImage | null;
	setPoemImage: (id: string, file: File) => Promise<void>;
	/** Atualiza escala, deslocamento e modo livre sem reenviar a imagem. */
	setPoemImageTransform: (id: string, patch: Partial<PageImage>) => void;
	setPoemImageDescription: (id: string, description: string) => void;
	clearPoemImage: (id: string) => void;
	setCoverImage: (file: File) => Promise<void>;
	setCoverImageDescription: (description: string) => void;
	clearCoverImage: () => void;
	addPoem: () => void;
	removePoem: (id: string) => void;
	movePoem: (id: string, direction: -1 | 1) => void;
	addPoemBlock: (id: string, kind: TextBlockKind) => void;
	applyPoemTemplate: (id: string) => Promise<void>;
	changePoemBlockText: (id: string, blockId: string, text: string) => void;
	removePoemBlock: (id: string, blockId: string) => void;
	movePoemBlockLayer: (
		id: string,
		blockId: string,
		direction: "front" | "back"
	) => void;
	togglePoemBlockLock: (id: string, blockId: string) => void;
	changePoemBlocks: (id: string, blocks: TextBlock[]) => void;
	addPoemShape: (id: string, kind: ShapeKind) => void;
	removePoemShape: (id: string, shapeId: string) => void;
	changePoemShape: (id: string, shapeId: string, patch: ShapeBlockPatch) => void;
	changePoemShapes: (id: string, shapes: ShapeBlock[]) => void;
	addPoemImageBlock: (id: string) => void;
	removePoemImageBlock: (id: string, blockId: string) => void;
	changePoemImageBlock: (id: string, blockId: string, patch: ImageBlockPatch) => void;
	changePoemImageBlocks: (id: string, blocks: ImageBlock[]) => void;
	movePoemImageBlockLayer: (
		id: string,
		blockId: string,
		direction: "front" | "back"
	) => void;
	togglePoemImageBlockLock: (id: string, blockId: string) => void;
	addPoemQrBlock: (id: string) => void;
	removePoemQrBlock: (id: string, blockId: string) => void;
	changePoemQrBlock: (id: string, blockId: string, patch: QrBlockPatch) => void;
	changePoemQrBlocks: (id: string, blocks: QrBlock[]) => void;
	movePoemQrBlockLayer: (
		id: string,
		blockId: string,
		direction: "front" | "back"
	) => void;
	togglePoemQrBlockLock: (id: string, blockId: string) => void;
	issues: DraftIssue[];
	issuesOf: (step: ZineStep) => DraftIssue[];
	statusOf: (step: ZineStep) => StepStatus;
	diagrammable: boolean;
	canOpen: (step: ZineStep) => boolean;
	download: () => Promise<void>;
	reset: () => void;
	/** Espelhamento do rascunho na conta, quando ha sessao. */
	conta: SalvarNaConta;
	/** Mensagem quando o zine pedido nao pode ser aberto. */
	erroAbertura: string | null;
	/** Oferta de levar o rascunho deste navegador para a conta. */
	migracao: Migracao;
};

/**
 * Estado do fluxo de criacao: capa, poesias, revisao e impressao.
 *
 * O rascunho vive aqui e e espelhado em `localStorage` a cada mudanca, entao
 * recarregar a pagina ou trocar de etapa nao perde o que ja foi escrito.
 */
export function useZineEditor(
	seedCover?: Cover,
	initialStep: ZineStep = "cover",
	zineId?: string
): ZineEditor {
	const [draft, setDraft] = useState<ZineDraft>(() => {
		const base = createDraft();
		return seedCover ? { ...base, cover: seedCover } : base;
	});
	// `ready` e derivado: sem `zineId` o rascunho local ja esta disponivel na
	// primeira pintura; com ele, so depois que o zine da conta chega.
	const [idCarregado, setIdCarregado] = useState<string | null>(null);
	const ready = zineId === undefined || idCarregado === zineId;
	const [erroAbertura, setErroAbertura] = useState<string | null>(null);
	// A referencia e a geometria da imagem vivem no rascunho; os bytes ficam no
	// storage. O estado derivado mantem os consumidores sem duas fontes de verdade.
	const images = draft.images;
	const [layoutFonts, setLayoutFonts] = useState<{
		id: FontId;
		fonts: PanelFonts;
	} | null>(null);
	const storage = useRef<ReturnType<typeof browserStorage> | null>(null);
	// Lido na primeira montagem, antes de o editor comecar a regravar: e o unico
	// momento em que o rascunho local prova que houve escrita sem conta.
	const [tinhaRascunhoLocal, setTinhaRascunhoLocal] = useState(false);
	const [decisaoMigracao, setDecisaoMigracao] = useState<DecisaoMigracao | null>(null);
	const localAgendado = useRef<ReturnType<typeof debounce<[ZineDraft]>> | null>(null);
	const pularSalvamentoInicial = useRef(false);
	// O callback do debounce roda fora do render: e o lugar seguro para marcar que
	// houve escrita sem conta sem disparar render em cascata.
	const statusSessao = useRef<string>("carregando");

	// So espelha na conta depois de ler o rascunho do navegador: antes disso o
	// estado inicial vazio sobrescreveria o zine salvo.
	const { sessao } = useSession();
	useEffect(() => {
		statusSessao.current = sessao.status;
	}, [sessao.status]);
	const conta = useSalvarNaConta(draft, sessao.status === "autenticado", ready);
	const migracao = useMigrarRascunho({
		lerStorage: () => storage.current,
		tinhaRascunhoLocal,
		autenticado: sessao.status === "autenticado",
		contaGravada: conta.estado === "salvo",
		decisao: decisaoMigracao,
		aoResponder: setDecisaoMigracao,
	});

	useEffect(() => {
		storage.current = browserStorage();
		// Recriar o agendador descartaria um pendente: libera antes.
		localAgendado.current?.liberar();
		localAgendado.current = debounce<[ZineDraft]>((alvo) => {
			saveDraft(storage.current, alvo);

			// Rascunho gravado sem conta e o que a oferta de migracao leva depois do
			// login. A leitura da montagem so cobre o que ja existia antes desta sessao.
			if (statusSessao.current === "anonimo" && draftTemConteudo(alvo)) {
				setTinhaRascunhoLocal(true);
			}
		}, LOCAL_SAVE_MS);

		// Abrir um zine da conta nao le o rascunho local: senao o que estava
		// neste navegador venceria o zine que a pessoa clicou.
		if (zineId) {
			return;
		}

		const stored = loadDraft(storage.current);
		setTinhaRascunhoLocal(stored !== null && draftTemConteudo(stored));
		setDecisaoMigracao(decisaoDeMigracao(storage.current));

		if (stored) {
			// O efeito de gravacao roda antes deste `setDraft` pintar. Sem o pulo,
			// o estado inicial vazio apagaria o rascunho (e o StrictMode reexecuta
			// os efeitos, repetindo a corrida).
			pularSalvamentoInicial.current = true;
			setDraft(stored);
		} else if (isZineStep(initialStep)) {
			setDraft((prev) => ({ ...prev, step: initialStep }));
		}

		// O rascunho salvo vence o seed: recarregar nunca volta ao formulario vazio.
	}, [initialStep, zineId]);

	// Gravar a cada tecla serializa o documento inteiro por caractere. O debounce
	// corta isso, mas so e seguro porque o pendente e liberado ao sair ou
	// esconder a aba: fechar o navegador nao pode custar o rascunho.
	useEffect(() => {
		if (!ready) {
			return;
		}

		if (pularSalvamentoInicial.current) {
			pularSalvamentoInicial.current = false;
			return;
		}

		localAgendado.current?.agendar(draft);
	}, [draft, ready]);

	useEffect(() => {
		const liberar = (): void => {
			localAgendado.current?.liberar();
		};
		const aoEsconder = (): void => {
			if (document.visibilityState === "hidden") {
				liberar();
			}
		};

		window.addEventListener("pagehide", liberar);
		document.addEventListener("visibilitychange", aoEsconder);

		return () => {
			window.removeEventListener("pagehide", liberar);
			document.removeEventListener("visibilitychange", aoEsconder);
			liberar();
		};
	}, []);

	const update = useCallback(
		(transform: (current: ZineDraft) => ZineDraft): void => {
			setDraft((prev) => transform(prev));
		},
		[]
	);

	const cover = draft.cover;
	const doc = draft.doc;
	const poems = useMemo(() => poemPages(doc), [doc]);
	const hasBlocks = poems.some((poem) => (poem.blocks?.length ?? 0) > 0);
	const formattedDate = useMemo(() => formatIsoDate(cover.date), [cover.date]);

	useEffect(() => {
		if (!hasBlocks) {
			return;
		}

		let active = true;
		const id = draft.cover.titleFont;

		loadPanelFonts(id).then(
			(fonts) => {
				if (active) {
					setLayoutFonts({ id, fonts });
				}
			},
			() => undefined
		);

		return () => {
			active = false;
		};
	}, [draft.cover.titleFont, hasBlocks]);

	const loadedFonts =
		layoutFonts?.id === draft.cover.titleFont ? layoutFonts.fonts : null;
	const layout = useMemo<DraftLayoutContext>(
		() => ({
			panel: previewPanelFor(draft.format),
			inset: mmToPt(draft.safetyMargin),
			fonts: loadedFonts
				? { title: loadedFonts.title, body: loadedFonts.body }
				: undefined,
		}),
		[draft.format, draft.safetyMargin, loadedFonts]
	);

	const issues = useMemo(() => draftIssues(draft, images, layout), [
		draft,
		images,
		layout,
	]);
	const diagrammable = useMemo(() => isDraftDiagrammable(draft), [draft]);
	const template = templateFor(draft.format);
	const forcedMode = template ? forcedPrintMode(template) : null;
	const printMode = forcedMode ?? draft.printMode;

	const setCoverField = (field: keyof Cover, value: string): void => {
		update((current) => ({
			...current,
			cover: { ...current.cover, [field]: value },
		}));
	};

	const setDate = (date: string): void => {
		setCoverField("date", date);
	};

	const setFormat = (format: ZineFormat): void => {
		update((current) => ({ ...current, format }));
	};

	const setPrintMode = (printMode: PrintMode): void => {
		update((current) => ({ ...current, printMode }));
	};

	const setMarks = (marks: boolean): void => {
		update((current) => ({ ...current, marks }));
	};

	const setSafetyMargin = (safetyMargin: number): void => {
		update((current) => ({ ...current, safetyMargin: safetyMarginFrom(safetyMargin) }));
	};

	const setFoldGuide = (foldGuide: boolean): void => {
		update((current) => ({ ...current, foldGuide }));
	};

	const setPageNumbers = (pageNumbers: boolean): void => {
		update((current) => ({ ...current, pageNumbers }));
	};

	const setBackground = (background: string): void => {
		update((current) => ({ ...current, background: pageBackgroundFrom(background) }));
	};

	const setPoemBackgroundColor = (id: string, background: string): void => {
		update((current) => ({
			...current,
			doc: setPoemBackground(current.doc, id, pageBackgroundFrom(background)),
		}));
	};

	const clearPoemBackground = (id: string): void => {
		update((current) => ({
			...current,
			doc: setPoemBackground(current.doc, id, null),
		}));
	};

	const goToStep = (step: ZineStep): void => {
		update((current) =>
			canEnterStep(current, step) ? { ...current, step } : current
		);
	};

	const nextStep = (): void => {
		update((current) => {
			const index = stepIndex(current.step);
			const target = STEPS[index + 1];

			if (!target || !canEnterStep(current, target.id)) {
				return current;
			}

			return { ...current, step: target.id };
		});
	};

	const previousStep = (): void => {
		update((current) => {
			const index = stepIndex(current.step);
			const target = STEPS[index - 1];

			return target ? { ...current, step: target.id } : current;
		});
	};

	/**
	 * Envia a imagem e associa a referencia ao poema.
	 *
	 * O upload valida o tipo real e as dimensoes antes de gravar; a resposta
	 * traz o tamanho natural que o layout usa para encaixar sem esticar. Erro
	 * de upload nao mexe no estado.
	 */
	const setPoemImage = async (id: string, file: File): Promise<void> => {
		if (!podeAdicionarImagem(images, id)) {
			toast.error(mensagemLimiteImagens());
			return;
		}

		const painel = layout.panel ?? previewPanelFor(draft.format);
		const inset = layout.inset ?? mmToPt(draft.safetyMargin);
		const caixa =
			id === COVER_PAGE_ID
				? painel
				: imageBoxFor(painel.width, painel.height, inset, draft.pageNumbers);
		const alvo = printPixelsFor(caixa.width, caixa.height);

		const resultado = await enviarImagem(file, alvo);

		if (!resultado.ok) {
			toast.error(resultado.motivo);
			return;
		}

		// Passa pela normalizacao do dominio, o mesmo caminho de um `PageImage`
		// vindo de JSON: campo faltando cai no padrao em vez de virar undefined.
		update((current) => {
			const imagem = pageImageFrom({
				assetId: resultado.imagem.id,
				naturalWidth: resultado.imagem.width,
				naturalHeight: resultado.imagem.height,
				alt: current.imageDescriptions[id] ?? "",
			});

			if (!imagem) {
				return current;
			}

			const poema = poemPages(current.doc).find((page) => page.id === id);
			const imageBlocks = (poema?.imageBlocks ?? []).map((block) => ({
				...block,
				assetId: imagem.assetId,
				naturalWidth: imagem.naturalWidth,
				naturalHeight: imagem.naturalHeight,
				scale: 1,
				offsetX: 0,
				offsetY: 0,
				alt: imagem.alt,
				stretchX: undefined,
				stretchY: undefined,
				freeAspect: undefined,
			}));

			return {
				...current,
				images: { ...current.images, [id]: imagem },
				imageDescriptions: {
					...current.imageDescriptions,
					[id]: current.imageDescriptions[id] ?? "",
				},
				doc: poema
					? setPoemImageBlocks(current.doc, id, imageBlocks)
					: current.doc,
			};
		});
	};

	/**
	 * Aplica um ajuste de geometria na imagem da pagina.
	 *
	 * Passa pela normalizacao do dominio para limitar deslocamento e deformacao;
	 * um patch invalido nao apaga a imagem que ja estava la.
	 */
	const setPoemImageTransform = (id: string, patch: Partial<PageImage>): void => {
		update((current) => {
			const atual = current.images[id];

			if (!atual) {
				return current;
			}

			const imagem = pageImageFrom({ ...atual, ...patch });

			if (!imagem) {
				return current;
			}

			return { ...current, images: { ...current.images, [id]: imagem } };
		});
	};

	const setPoemImageDescription = (id: string, description: string): void => {
		const alt = imageAltFrom(description);

		update((current) => {
			const atual = current.images[id];
			const poema = poemPages(current.doc).find((page) => page.id === id);
			const imageBlocks = (poema?.imageBlocks ?? []).map((block) => ({
				...block,
				alt,
			}));

			return {
				...current,
				images: atual
					? { ...current.images, [id]: { ...atual, alt } }
					: current.images,
				imageDescriptions: { ...current.imageDescriptions, [id]: alt },
				doc: poema
					? setPoemImageBlocks(current.doc, id, imageBlocks)
					: current.doc,
			};
		});
	};

	const clearPoemImage = (id: string): void => {
		update((current) => {
			const imagens = { ...current.images };
			const descricoes = { ...current.imageDescriptions };

			delete imagens[id];
			delete descricoes[id];

			return {
				...current,
				images: imagens,
				imageDescriptions: descricoes,
				doc: setPoemImageBlocks(current.doc, id, []),
			};
		});
	};

	const setCoverImage = (file: File): Promise<void> => setPoemImage(COVER_PAGE_ID, file);

	const setCoverImageDescription = (description: string): void =>
		setPoemImageDescription(COVER_PAGE_ID, description);

	const clearCoverImage = (): void => clearPoemImage(COVER_PAGE_ID);

	const changeField = (id: string, field: PageField, value: string): void => {
		update((current) => ({
			...current,
			doc: setPoemField(current.doc, id, field, value),
		}));
	};

	const addPoem = (): void => {
		update((current) => ({ ...current, doc: addPage(current.doc) }));
	};

	const removePoem = (id: string): void => {
		update((current) => {
			const images = { ...current.images };
			const imageDescriptions = { ...current.imageDescriptions };

			delete images[id];
			delete imageDescriptions[id];

			return {
				...current,
				doc: removePage(current.doc, id),
				images,
				imageDescriptions,
			};
		});
	};

	const movePoem = (id: string, direction: -1 | 1): void => {
		update((current) => ({
			...current,
			doc: movePage(current.doc, id, direction),
		}));
	};

	const addPoemBlock = (id: string, kind: TextBlockKind): void => {
		update((current) => {
			const poem = poemPages(current.doc).find((page) => page.id === id);

			if (!poem) {
				return current;
			}

			const panel = previewPanelFor(current.format);
			const blocks = appendTextBlock(poem.blocks ?? [], kind, {
				...panel,
				inset: mmToPt(current.safetyMargin),
			}).map((block, index, all) =>
				index === all.length - 1
					? { ...block, font: current.cover.titleFont }
					: block
			);

			return {
				...current,
				doc: setPoemBlocks(current.doc, id, blocks),
			};
		});
	};

	const applyPoemTemplate = async (id: string): Promise<void> => {
		const poem = poemPages(draft.doc).find((page) => page.id === id);

		if (!poem) {
			return;
		}

		if (images[id]) {
			toast.info(
				"O layout de exemplo não inclui imagem. Remova a imagem desta poesia para aplicá-lo."
			);
			return;
		}

		const fonts = await loadPanelFonts(draft.cover.titleFont).catch(() => null);

		if (!fonts) {
			toast.error("Não foi possível carregar as fontes do layout de exemplo.");
			return;
		}

		const resultado = templateInicialFor(
			draft.format,
			{
				title: poem.title,
				subtitle: poem.subtitle,
				date: formatIsoDate(poem.date),
				body: poem.body,
			},
			fonts,
			{
				inset: mmToPt(draft.safetyMargin),
				pageNumbers: draft.pageNumbers,
				font: draft.cover.titleFont,
			}
		);

		if (!resultado) {
			toast.info("Essa dobra ainda não tem layout de exemplo.");
			return;
		}

		if (resultado.pageCount > 1) {
			toast.info(
				"O layout de exemplo cabe em uma página. Reduza o texto ou continue com o layout automático."
			);
			return;
		}

		if (resultado.blocks.length === 0) {
			toast.info(
				"Não há espaço para o corpo do texto com a margem e a numeração atuais. Reduza a margem ou desligue a numeração."
			);
			return;
		}

		update((current) => ({
			...current,
			doc: setPoemBlocks(current.doc, id, resultado.blocks),
		}));
	};

	const changePoemBlockText = (
		id: string,
		blockId: string,
		text: string
	): void => {
		update((current) => {
			const poem = poemPages(current.doc).find((page) => page.id === id);

			if (!poem) {
				return current;
			}

			return {
				...current,
				doc: setPoemBlocks(
					current.doc,
					id,
					updateTextBlock(poem.blocks ?? [], blockId, { text })
				),
			};
		});
	};

	const removePoemBlock = (id: string, blockId: string): void => {
		update((current) => {
			const poem = poemPages(current.doc).find((page) => page.id === id);

			if (!poem) {
				return current;
			}

			return {
				...current,
				doc: setPoemBlocks(
					current.doc,
					id,
					removeTextBlock(poem.blocks ?? [], blockId)
				),
			};
		});
	};

	const movePoemBlockLayer = (
		id: string,
		blockId: string,
		direction: "front" | "back"
	): void => {
		update((current) => {
			const poem = poemPages(current.doc).find((page) => page.id === id);

			if (!poem) {
				return current;
			}

			return {
				...current,
				doc: setPoemBlocks(
					current.doc,
					id,
					moveTextBlockLayer(poem.blocks ?? [], blockId, direction)
				),
			};
		});
	};

	const togglePoemBlockLock = (id: string, blockId: string): void => {
		update((current) => {
			const poem = poemPages(current.doc).find((page) => page.id === id);

			if (!poem) {
				return current;
			}

			return {
				...current,
				doc: setPoemBlocks(
					current.doc,
					id,
					toggleTextBlockLock(poem.blocks ?? [], blockId)
				),
			};
		});
	};

	const addPoemShape = (id: string, kind: ShapeKind): void => {
		update((current) => {
			const poem = poemPages(current.doc).find((page) => page.id === id);

			if (!poem) {
				return current;
			}

			const panel = previewPanelFor(current.format);
			const shapes = addShapeBlock(poem.shapes ?? [], kind, {
				...panel,
				inset: mmToPt(current.safetyMargin),
			}, nextTextBlockZ(poem.blocks ?? []));

			return { ...current, doc: setPoemShapes(current.doc, id, shapes) };
		});
	};

	const removePoemShape = (id: string, shapeId: string): void => {
		update((current) => {
			const poem = poemPages(current.doc).find((page) => page.id === id);

			if (!poem) {
				return current;
			}

			return {
				...current,
				doc: setPoemShapes(current.doc, id, removeShapeBlock(poem.shapes ?? [], shapeId)),
			};
		});
	};

	const changePoemShape = (
		id: string,
		shapeId: string,
		patch: ShapeBlockPatch
	): void => {
		update((current) => {
			const poem = poemPages(current.doc).find((page) => page.id === id);

			if (!poem) {
				return current;
			}

			return {
				...current,
				doc: setPoemShapes(
					current.doc,
					id,
					updateShapeBlock(poem.shapes ?? [], shapeId, patch)
				),
			};
		});
	};

	const changePoemShapes = (id: string, shapes: ShapeBlock[]): void => {
		update((current) => ({ ...current, doc: setPoemShapes(current.doc, id, shapes) }));
	};

	const addPoemImageBlock = (id: string): void => {
		const imagem = images[id];

		if (!imagem) {
			toast.info("Adicione uma imagem à página antes de inseri-la no layout.");
			return;
		}

		update((current) => {
			const poema = poemPages(current.doc).find((page) => page.id === id);

			if (!poema) {
				return current;
			}

			const panel = previewPanelFor(current.format);
			const baseZ =
				Math.max(
					-1,
					...(poema.blocks ?? []).map((block) => block.z),
					...(poema.shapes ?? []).map((shape) => shape.z),
					...(poema.imageBlocks ?? []).map((block) => block.z)
				) + 1;
			const imageBlocks = addImageBlock(
				poema.imageBlocks ?? [],
				imagem,
				{ ...panel, inset: mmToPt(current.safetyMargin) },
				baseZ
			);

			return { ...current, doc: setPoemImageBlocks(current.doc, id, imageBlocks) };
		});
	};

	const removePoemImageBlock = (id: string, blockId: string): void => {
		update((current) => {
			const poema = poemPages(current.doc).find((page) => page.id === id);

			if (!poema) {
				return current;
			}

			return {
				...current,
				doc: setPoemImageBlocks(
					current.doc,
					id,
					removeImageBlock(poema.imageBlocks ?? [], blockId)
				),
			};
		});
	};

	const changePoemImageBlock = (
		id: string,
		blockId: string,
		patch: ImageBlockPatch
	): void => {
		update((current) => {
			const poema = poemPages(current.doc).find((page) => page.id === id);

			if (!poema) {
				return current;
			}

			return {
				...current,
				doc: setPoemImageBlocks(
					current.doc,
					id,
					updateImageBlock(poema.imageBlocks ?? [], blockId, patch)
				),
			};
		});
	};

	const changePoemImageBlocks = (id: string, blocks: ImageBlock[]): void => {
		update((current) => ({
			...current,
			doc: setPoemImageBlocks(current.doc, id, blocks),
		}));
	};

	const movePoemImageBlockLayer = (
		id: string,
		blockId: string,
		direction: "front" | "back"
	): void => {
		update((current) => {
			const poema = poemPages(current.doc).find((page) => page.id === id);

			if (!poema) {
				return current;
			}

			return {
				...current,
				doc: setPoemImageBlocks(
					current.doc,
					id,
					moveImageBlockLayer(poema.imageBlocks ?? [], blockId, direction)
				),
			};
		});
	};

	const togglePoemImageBlockLock = (id: string, blockId: string): void => {
		update((current) => {
			const poema = poemPages(current.doc).find((page) => page.id === id);

			if (!poema) {
				return current;
			}

			return {
				...current,
				doc: setPoemImageBlocks(
					current.doc,
					id,
					toggleImageBlockLock(poema.imageBlocks ?? [], blockId)
				),
			};
		});
	};

	const addPoemQrBlock = (id: string): void => {
		update((current) => {
			const poema = poemPages(current.doc).find((page) => page.id === id);

			if (!poema) {
				return current;
			}

			const panel = previewPanelFor(current.format);
			const baseZ =
				Math.max(
					-1,
					...(poema.blocks ?? []).map((block) => block.z),
					...(poema.shapes ?? []).map((shape) => shape.z),
					...(poema.imageBlocks ?? []).map((block) => block.z),
					...(poema.qrBlocks ?? []).map((block) => block.z)
				) + 1;
			const qrBlocks = addQrBlock(
				poema.qrBlocks ?? [],
				{ ...panel, inset: mmToPt(current.safetyMargin) },
				baseZ
			);

			return { ...current, doc: setPoemQrBlocks(current.doc, id, qrBlocks) };
		});
	};

	const removePoemQrBlock = (id: string, blockId: string): void => {
		update((current) => {
			const poema = poemPages(current.doc).find((page) => page.id === id);

			if (!poema) {
				return current;
			}

			return {
				...current,
				doc: setPoemQrBlocks(
					current.doc,
					id,
					removeQrBlock(poema.qrBlocks ?? [], blockId)
				),
			};
		});
	};

	const changePoemQrBlock = (
		id: string,
		blockId: string,
		patch: QrBlockPatch
	): void => {
		update((current) => {
			const poema = poemPages(current.doc).find((page) => page.id === id);

			if (!poema) {
				return current;
			}

			return {
				...current,
				doc: setPoemQrBlocks(
					current.doc,
					id,
					updateQrBlock(poema.qrBlocks ?? [], blockId, patch)
				),
			};
		});
	};

	const changePoemQrBlocks = (id: string, blocks: QrBlock[]): void => {
		update((current) => ({
			...current,
			doc: setPoemQrBlocks(current.doc, id, blocks),
		}));
	};

	const movePoemQrBlockLayer = (
		id: string,
		blockId: string,
		direction: "front" | "back"
	): void => {
		update((current) => {
			const poema = poemPages(current.doc).find((page) => page.id === id);

			if (!poema) {
				return current;
			}

			return {
				...current,
				doc: setPoemQrBlocks(
					current.doc,
					id,
					moveQrBlockLayer(poema.qrBlocks ?? [], blockId, direction)
				),
			};
		});
	};

	const togglePoemQrBlockLock = (id: string, blockId: string): void => {
		update((current) => {
			const poema = poemPages(current.doc).find((page) => page.id === id);

			if (!poema) {
				return current;
			}

			return {
				...current,
				doc: setPoemQrBlocks(
					current.doc,
					id,
					toggleQrBlockLock(poema.qrBlocks ?? [], blockId)
				),
			};
		});
	};

	const changePoemBlocks = (id: string, blocks: TextBlock[]): void => {
		update((current) => ({
			...current,
			doc: setPoemBlocks(current.doc, id, blocks),
		}));
	};

	const issuesOf = (step: ZineStep): DraftIssue[] =>
		issues.filter((issue) => issue.step === step);

	const statusOf = (step: ZineStep): StepStatus => stepStatus(draft, step, images, layout);

	const canOpen = (step: ZineStep): boolean => canEnterStep(draft, step);

	const download = async (): Promise<void> => {
		if (!isFormatAvailable(draft.format)) {
			toast.info("Essa dobra ainda está em desenvolvimento. Em breve!");
			return;
		}

		const input: ZinePdfInput = {
			coverTitle: cover.title,
			authorName: cover.author,
			titleFont: cover.titleFont,
			authorFont: cover.authorFont,
			date: formattedDate,
			format: draft.format,
			printMode,
			marks: draft.marks,
			safetyMarginMm: draft.safetyMargin,
			foldGuide: draft.foldGuide,
			pageNumbers: draft.pageNumbers,
			background: draft.background,
			coverImage: images[COVER_PAGE_ID] ?? null,
			poems: poems.map((poem) => ({
				title: poem.title,
				subtitle: poem.subtitle,
				date: formatIsoDate(poem.date),
				body: poem.body,
				blocks: poem.blocks,
				shapes: poem.shapes,
				imageBlocks: poem.imageBlocks,
				qrBlocks: poem.qrBlocks,
				background: poem.background ?? draft.background,
				image: images[poem.id] ?? null,
			})),
			images: await loadImageBytesFor(images, zineId ?? conta.zineId),
		};

		const bytes = await generateZinePdf(input);
		downloadBlob(bytes, zineFileName(cover.title, cover.date));
	};


	// Ajuste em tempo de render: quando a URL passa a apontar para o zine que este
	// editor acabou de criar, ele ja esta carregado e nao precisa de novo GET.
	if (zineId !== undefined && zineId === conta.zineId && idCarregado !== zineId) {
		setIdCarregado(zineId);
	}

	// O primeiro salvamento cria o zine e o id passa a ir na URL. Sem isso,
	// recarregar a pagina voltaria a "rascunho local" e o proximo salvamento
	// criaria outro zine para o mesmo texto: foi assim que a aba "Meus zines"
	// encheu de duplicatas.
	const idNaUrl = useRef<string | null>(null);

	useEffect(() => {
		if (!conta.zineId || conta.zineId === idNaUrl.current) {
			return;
		}

		idNaUrl.current = conta.zineId;

		const url = new URL(window.location.href);
		url.searchParams.set("zine", conta.zineId);
		window.history.replaceState(null, "", url.toString());
	}, [conta.zineId]);

	// Abrir um zine da conta: busca, converte em rascunho e assume o id para os
	// proximos salvamentos atualizarem este zine em vez de criar outro.
	useEffect(() => {
		if (!zineId) {
			return;
		}

		// A URL aponta para o zine que este editor acabou de criar: ele ja esta
		// carregado, e buscar de novo sobrescreveria o rascunho em digitacao pela
		// copia do banco. `idCarregado` ja foi ajustado no render.
		if (zineId === conta.zineId) {
			return;
		}

		let vivo = true;

		void obterZine(zineId).then((resultado) => {
			if (!vivo) {
				return;
			}

			if (!resultado.ok) {
				setErroAbertura(resultado.motivo);
				setIdCarregado(zineId);
				return;
			}

			const aberto = draftDoZine(resultado.zine);

			if (!aberto) {
				// JSON de uma versao que o dominio nao entende: abrir vazio faria a
				// proxima gravacao apagar o conteudo do autor.
				setErroAbertura("Este zine nao pode ser aberto no editor.");
				setIdCarregado(zineId);
				return;
			}

			setDraft(aberto);
			conta.adotar(
				resultado.zine.id,
				aberto,
				resultado.zine.visibility,
				resultado.zine.category?.id ?? null
			);
			setIdCarregado(zineId);
		});

		return () => {
			vivo = false;
		};
		// `conta.adotar` e estavel; incluir `conta` recriaria o efeito a cada gravacao.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [zineId]);

	// Um salvamento local agendado poderia reescrever o rascunho logo depois da
	// limpeza, deixando uma copia orfa no navegador.
	const migracaoComLimpeza: Migracao = {
		...migracao,
		aceitar: (): void => {
			localAgendado.current?.cancelar();
			migracao.aceitar();
		},
	};

	const reset = (): void => {
		clearDraft(storage.current);
		// Zine novo sem conta: ha algo novo a oferecer quando a pessoa entrar.
		limparDecisao(storage.current);
		setDecisaoMigracao(null);
		conta.desvincular();
		setDraft(createDraft());
	};

	return {
		ready,
		erroAbertura,
		step: draft.step,
		stepNumber: stepIndex(draft.step) + 1,
		totalSteps: STEPS.length,
		goToStep,
		nextStep,
		previousStep,
		cover,
		setCoverField,
		doc,
		poems,
		date: cover.date,
		setDate,
		formattedDate,
		format: draft.format,
		setFormat,
		printMode,
		printModeLocked: forcedMode !== null,
		setPrintMode,
		marks: draft.marks,
		setMarks,
		safetyMargin: draft.safetyMargin,
		setSafetyMargin,
		safetyMarginPt: mmToPt(draft.safetyMargin),
		foldGuide: draft.foldGuide,
		setFoldGuide,
		pageNumbers: draft.pageNumbers,
		setPageNumbers,
		background: draft.background,
		setBackground,
		setPoemBackground: setPoemBackgroundColor,
		clearPoemBackground,
		changeField,
		images,
		coverImage: images[COVER_PAGE_ID] ?? null,
		setPoemImage,
		setPoemImageTransform,
		setPoemImageDescription,
		clearPoemImage,
		setCoverImage,
		setCoverImageDescription,
		clearCoverImage,
		addPoem,
		removePoem,
		movePoem,
		addPoemBlock,
		applyPoemTemplate,
		changePoemBlockText,
		removePoemBlock,
		movePoemBlockLayer,
		togglePoemBlockLock,
		changePoemBlocks,
		addPoemShape,
		removePoemShape,
		changePoemShape,
		changePoemShapes,
		addPoemImageBlock,
		removePoemImageBlock,
		changePoemImageBlock,
		changePoemImageBlocks,
		movePoemImageBlockLayer,
		togglePoemImageBlockLock,
		addPoemQrBlock,
		removePoemQrBlock,
		changePoemQrBlock,
		changePoemQrBlocks,
		movePoemQrBlockLayer,
		togglePoemQrBlockLock,
		issues,
		issuesOf,
		statusOf,
		diagrammable,
		canOpen,
		download,
		reset,
		conta,
		migracao: migracaoComLimpeza,
	};
}
