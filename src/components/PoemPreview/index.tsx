"use client";

import type { JSX } from "react";
import { useEffect, useMemo, useState } from "react";
import PageCanvas from "@/components/PageCanvas";
import PaginaDesenhada from "@/components/PaginaDesenhada";
import type { ImageBlock, PageImage, QrBlock, ShapeBlock, TextBlock, ZineFormat } from "@/domain";
import { resolveImageUrl, useImageUrl } from "@/hooks/useImageUrl";
import type { FontId } from "@/lib/fonts";
import {
	layoutPreview,
	loadPanelFonts,
	withPageNumber,
	previewPanelFor,
} from "@/lib/preview";
import type { PanelFonts, PanelLayout } from "@/lib/preview";

type Props = {
	title: string;
	subtitle: string;
	date: string;
	body: string;
	/** Fonte do titulo do zine: o painel inteiro usa esta face. */
	font: FontId;
	/** Dobra escolhida: define o tamanho do painel medido no preview. */
	format: ZineFormat;
	/** Margem de seguranca do PDF, em pontos: o preview mede na mesma caixa. */
	safetyMargin: number;
	/** Imagem desta sessao; os bytes existem apenas no navegador. */
	image?: PageImage | null;
	/** Blocos posicionados; quando existem, substituem os campos algoritmicos. */
	blocks?: TextBlock[];
	/** Formas posicionadas por cima do layout da pagina. */
	shapes?: ShapeBlock[];
	/** Imagens posicionadas no canvas livre. */
	imageBlocks?: ImageBlock[];
	/** Arquivos e links posicionados no canvas livre. */
	qrBlocks?: QrBlock[];
	/** Cor de fundo resolvida para esta pagina. */
	background?: string;
	/** Persiste a geometria dos blocos ajustada no canvas. */
	onBlocksChange?: (blocks: TextBlock[]) => void;
	/** Persiste a geometria das formas ajustada no canvas. */
	onShapesChange?: (shapes: ShapeBlock[]) => void;
	/** Persiste a geometria das imagens ajustada no canvas. */
	onImageBlocksChange?: (imageBlocks: ImageBlock[]) => void;
	/** Persiste a geometria dos arquivos ajustada no canvas. */
	onQrBlocksChange?: (qrBlocks: QrBlock[]) => void;
	/** Habilita o canvas de selecao, arraste e redimensionamento. */
	editable?: boolean;
	/** Numera os paineis, como o PDF faz quando a opcao esta ligada. */
	pageNumbers?: boolean;
	/** Numero da primeira pagina desta poesia na ordem de leitura do zine. */
	firstPage?: number;
};

// As fontes vivem em globals.css apontando para os mesmos TTF que o PDF embute.
const FAMILY: Record<FontId, string> = {
	geistSans: "Geist Zine Sans",
	geistMono: "Geist Zine Mono",
};

async function loadFaces(family: string): Promise<void> {
	if (typeof document === "undefined" || !document.fonts) {
		return;
	}

	await Promise.all([
		document.fonts.load(`400 16px "${family}"`),
		document.fonts.load(`700 16px "${family}"`),
	]);
}

export default function PoemPreview({
	title,
	subtitle,
	date,
	body,
	font,
	format,
	safetyMargin,
	image = null,
	blocks,
	shapes,
	imageBlocks,
	qrBlocks,
	background,
	onBlocksChange,
	onShapesChange,
	onImageBlocksChange,
	onQrBlocksChange,
	editable = false,
	pageNumbers = false,
	firstPage = 1,
}: Props): JSX.Element {
	// A fonte carregada vem junto com o id: quando o autor troca de fonte, o
	// id deixa de bater e o preview volta ao estado de carregamento sem
	// precisar zerar o estado dentro do efeito.
	const [loaded, setLoaded] = useState<{ id: FontId; fonts: PanelFonts } | null>(null);

	useEffect(() => {
		let active = true;

		// O layout mede com o TTF real; o SVG so desenha igual se a
		// mesma face ja estiver carregada, senao o navegador cai no
		// fallback e as larguras divergem do PDF.
		Promise.all([loadPanelFonts(font), loadFaces(FAMILY[font])]).then(
			([fonts]) => {
				if (active) {
					setLoaded({ id: font, fonts });
				}
			},
			() => undefined
		);

		return () => {
			active = false;
		};
	}, [font]);

	const fonts = loaded?.id === font ? loaded.fonts : null;
	const [editState, setEditState] = useState<{
		source: PanelLayout[];
		pages: PanelLayout[];
	} | null>(null);
	const [selected, setSelected] = useState<number | null>(null);
	const [editing, setEditing] = useState(false);

	const painel = useMemo(() => previewPanelFor(format), [format]);
	const imageUrl = useImageUrl(image?.assetId ?? null);

	const pages = useMemo<PanelLayout[]>(
		() =>
			fonts
				? layoutPreview(
					{ title, subtitle, date, body, background },
					fonts,
					painel,
					safetyMargin,
					image,
					blocks,
					shapes,
					pageNumbers,
					imageBlocks,
					qrBlocks
				).map((page, index) =>
					pageNumbers
						? withPageNumber(page, firstPage + index, fonts.date)
						: page
				)
				: [],
		[
			fonts,
			painel,
			safetyMargin,
			title,
			subtitle,
			date,
			body,
			background,
			image,
			blocks,
			shapes,
			imageBlocks,
			qrBlocks,
			pageNumbers,
			firstPage,
		]
	);
	const shown = editState?.source === pages ? editState.pages : pages;

	if (!fonts) {
		return (
			<p className="text-sm text-[var(--muted)]">Carregando pré-visualização...</p>
		);
	}

	const commitLayout = (index: number, next: PanelLayout): void => {
		setEditState((current) => {
			const base = current?.source === pages ? current.pages : pages;

			return {
				source: pages,
				pages: base.map((item, itemIndex) => (itemIndex === index ? next : item)),
			};
		});

		if (onBlocksChange && blocks && blocks.length > 0) {
			onBlocksChange(
				blocks.map((block) => {
					const element = next.elements.find(
						(item) => item.type === "text" && item.id === block.id
					);

					if (!element || element.type !== "text") {
						return block;
					}

					return {
						...block,
						x: element.rect.x,
						y: element.rect.y,
						width: element.rect.width,
						height: element.rect.height,
					};
				})
			);
		}

		if (onShapesChange && shapes && shapes.length > 0) {
			onShapesChange(
				shapes.map((shape) => {
					const element = next.elements.find(
						(item) => item.type === "shape" && item.id === shape.id
					);

					if (!element || element.type !== "shape") {
						return shape;
					}

					return {
						...shape,
						x: element.rect.x,
						y: element.rect.y,
						width: element.rect.width,
						height: element.rect.height,
					};
				})
			);
		}
		if (onImageBlocksChange && imageBlocks && imageBlocks.length > 0) {
			onImageBlocksChange(
				imageBlocks.map((block) => {
					const element = next.elements.find(
						(item) => item.type === "image" && item.id === block.id
					);

					if (!element || element.type !== "image") {
						return block;
					}

					return {
						...block,
						x: element.clip.x,
						y: element.clip.y,
						width: element.clip.width,
						height: element.clip.height,
					};
				})
			);
		}

		if (onQrBlocksChange && qrBlocks && qrBlocks.length > 0) {
			onQrBlocksChange(
				qrBlocks.map((block) => {
					const element = next.elements.find(
						(item) => item.type === "qr" && item.id === block.id
					);

					if (!element || element.type !== "qr") {
						return block;
					}

					return {
						...block,
						x: element.rect.x,
						y: element.rect.y,
						width: element.rect.width,
						height: element.rect.height,
					};
				})
			);
		}
	};

	return (
		<div className="space-y-4">
			{editable ? (
				<div className="flex justify-end">
					<button
						type="button"
						onClick={() => {
							setEditState({ source: pages, pages });
							setEditing((current) => !current);
						}}
						className="rounded-full border border-zinc-400 dark:border-zinc-600 px-4 py-1 text-sm font-semibold hover:border-[var(--purple)] cursor-pointer dark:border-zinc-600"
					>
						{editing ? "Concluir ajustes" : "Ajustar posições"}
					</button>
				</div>
			) : null}

			{shown.map((page, index) => (
				<figure key={index} className="space-y-1">
					{editing ? (
						<PageCanvas
							layout={page}
							selected={selected}
							onSelect={setSelected}
							onChange={(next) => commitLayout(index, next)}
							resolveImage={(assetId) => resolveImageUrl(assetId)}
						/>
					) : (
						<PaginaDesenhada
							layout={page}
							label={`Pré-visualização da página ${firstPage + index}`}
							font={font}
							imageUrl={imageUrl}
							imageAlt={index === 0 ? image?.alt : null}
						/>
						)}
					<figcaption className="text-center text-xs text-[var(--muted)]">
						{index === 0
							? `Página ${firstPage}`
							: `Continuação ${index} · página ${firstPage + index}`}
					</figcaption>
				</figure>
			))}
		</div>
	);
}
