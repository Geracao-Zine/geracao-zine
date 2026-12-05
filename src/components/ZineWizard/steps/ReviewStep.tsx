"use client";

import type { JSX } from "react";
import CoverCard from "@/components/CoverCard";
import IssueList from "@/components/IssueList";
import PoemPreview from "@/components/PoemPreview";
import PoemGrid from "./PoemGrid";
import type {
	Cover,
	DraftIssue,
	ImageBlock,
	ImageBlockPatch,
	PageField,
	PageImage,
	PoemPage,
	QrBlock,
	QrBlockPatch,
	ShapeBlock,
	ShapeBlockPatch,
	ShapeKind,
	TextBlock,
	TextBlockKind,
	ZineDoc,
	ZineFormat,
	ZineStep,
} from "@/domain";
import { COVER_PAGE_ID, formatIsoDate } from "@/domain";
import type { FontId } from "@/lib/fonts";
import type { BibliotecaDeBlocos } from "@/lib/blocos/types";
import { useImageUrl } from "@/hooks/useImageUrl";
import { usePreviewPageStarts } from "@/hooks/usePreviewPageStarts";

type Props = {
	cover: Cover;
	formattedDate: string;
	doc: ZineDoc;
	background: string;
	format: ZineFormat;
	/** Margem de seguranca do PDF, em pontos. */
	safetyMargin: number;
	/** Numera os paineis do preview, como o PDF faz quando a opcao esta ligada. */
	pageNumbers: boolean;
	/** Fonte do titulo: o preview mede com ela para numerar igual ao PDF. */
	font: FontId;
	poems: PoemPage[];
	issues: DraftIssue[];
	diagrammable: boolean;
	onChange: (id: string, field: PageField, value: string) => void;
	onBackgroundChange: (id: string, color: string) => void;
	onBackgroundClear: (id: string) => void;
	onAdd: () => void;
	onMove: (id: string, direction: -1 | 1) => void;
	onRemove: (id: string) => void;
	onGoTo: (step: ZineStep) => void;
	images: Record<string, PageImage>;
	onImageChange: (id: string, file: File) => void;
	onImageTransform: (id: string, patch: Partial<PageImage>) => void;
	onImageDescriptionChange: (id: string, description: string) => void;
	onImageClear: (id: string) => void;
	onAddBlock: (id: string, kind: TextBlockKind) => void;
	onApplyTemplate: (id: string) => Promise<void>;
	onBlockTextChange: (id: string, blockId: string, text: string) => void;
	onBlockRemove: (id: string, blockId: string) => void;
	onBlockLayerChange: (
		id: string,
		blockId: string,
		direction: "front" | "back"
	) => void;
	onBlockLockToggle: (id: string, blockId: string) => void;
	onAddShape: (id: string, kind: ShapeKind) => void;
	onRemoveShape: (id: string, shapeId: string) => void;
	onShapeChange: (id: string, shapeId: string, patch: ShapeBlockPatch) => void;
	onBlocksChange: (id: string, blocks: TextBlock[]) => void;
	onShapesChange: (id: string, shapes: ShapeBlock[]) => void;
	onAddImageBlock: (id: string) => void;
	onRemoveImageBlock: (id: string, blockId: string) => void;
	onImageBlockChange: (id: string, blockId: string, patch: ImageBlockPatch) => void;
	onImageBlockLayerChange: (
		id: string,
		blockId: string,
		direction: "front" | "back"
	) => void;
	onImageBlockLockToggle: (id: string, blockId: string) => void;
	onImageBlocksChange: (id: string, imageBlocks: ImageBlock[]) => void;
	onAddQrBlock: (id: string) => void;
	onRemoveQrBlock: (id: string, blockId: string) => void;
	onQrBlockChange: (id: string, blockId: string, patch: QrBlockPatch) => void;
	onQrBlockLayerChange: (
		id: string,
		blockId: string,
		direction: "front" | "back"
	) => void;
	onQrBlockLockToggle: (id: string, blockId: string) => void;
	onQrBlocksChange: (id: string, qrBlocks: QrBlock[]) => void;
	biblioteca: BibliotecaDeBlocos;
};

export default function ReviewStep({
	cover,
	formattedDate,
	doc,
	background,
	format,
	safetyMargin,
	pageNumbers,
	font,
	poems,
	issues,
	diagrammable,
	onChange,
	onBackgroundChange,
	onBackgroundClear,
	onAdd,
	onMove,
	onRemove,
	onGoTo,
	images,
	onImageChange,
	onImageTransform,
	onImageDescriptionChange,
	onImageClear,
	onAddBlock,
	onApplyTemplate,
	onBlockTextChange,
	onBlockRemove,
	onBlockLayerChange,
	onBlockLockToggle,
	onAddShape,
	onRemoveShape,
	onShapeChange,
	onBlocksChange,
	onShapesChange,
	onAddImageBlock,
	onRemoveImageBlock,
	onImageBlockChange,
	onImageBlockLayerChange,
	onImageBlockLockToggle,
	onImageBlocksChange,
	onAddQrBlock,
	onRemoveQrBlock,
	onQrBlockChange,
	onQrBlockLayerChange,
	onQrBlockLockToggle,
	onQrBlocksChange,
	biblioteca,
}: Props): JSX.Element {
	const starts = usePreviewPageStarts(poems, font, format, safetyMargin, images, pageNumbers);
	const coverImageUrl = useImageUrl(images[COVER_PAGE_ID]?.assetId ?? null);

	return (
		<div className="space-y-10">
			<section className="grid grid-cols-1 lg:grid-cols-[minmax(0,20rem)_1fr] gap-8 items-start">
				<div>
					<h2 className="font-semibold mb-3">Capa</h2>
					<div className="max-w-xs">
						<CoverCard
							cover={cover}
							formattedDate={formattedDate}
							imageUrl={coverImageUrl}
							imageAlt={images[COVER_PAGE_ID]?.alt ?? null}
						/>
					</div>
					<button
						type="button"
						onClick={() => onGoTo("cover")}
						className="mt-4 text-sm font-semibold text-[var(--accent)] underline cursor-pointer"
					>
						Editar capa e autoria
					</button>
				</div>

				<div className="space-y-4">
					<h2 className="font-semibold">Pendências antes de diagramar</h2>
					<IssueList
						issues={issues}
						emptyMessage="Nenhuma pendência: o zine pode ser diagramado."
					/>
					<p
						className={`text-sm ${diagrammable
							? "text-green-700 dark:text-green-400"
							: "text-[var(--muted)]"}`}
					>
						{diagrammable
							? "Conteúdo mínimo atingido: a etapa de dobra está liberada."
							: "Para liberar a etapa de dobra, preencha o título, a autoria e ao menos uma poesia com texto."}
					</p>
				</div>
			</section>

			<section className="space-y-4">
				<h2 className="font-semibold">Conteúdo das poesias</h2>
				<PoemGrid
					doc={doc}
					poems={poems}
					background={background}
					onChange={onChange}
					onBackgroundChange={onBackgroundChange}
					onBackgroundClear={onBackgroundClear}
					onAdd={onAdd}
					onMove={onMove}
					onRemove={onRemove}
					images={images}
					format={format}
					safetyMargin={safetyMargin}
					pageNumbers={pageNumbers}
					onImageChange={onImageChange}
					onImageTransform={onImageTransform}
					onImageClear={onImageClear}
					onImageDescriptionChange={onImageDescriptionChange}
					onAddBlock={onAddBlock}
					onApplyTemplate={onApplyTemplate}
					onBlockTextChange={onBlockTextChange}
					onBlockRemove={onBlockRemove}
					onBlockLayerChange={onBlockLayerChange}
					onBlockLockToggle={onBlockLockToggle}
					onAddShape={onAddShape}
					onRemoveShape={onRemoveShape}
					onShapeChange={onShapeChange}
					onAddImageBlock={onAddImageBlock}
					onRemoveImageBlock={onRemoveImageBlock}
					onImageBlockChange={onImageBlockChange}
					onImageBlockLayerChange={onImageBlockLayerChange}
					onImageBlockLockToggle={onImageBlockLockToggle}
					onAddQrBlock={onAddQrBlock}
					onRemoveQrBlock={onRemoveQrBlock}
					onQrBlockChange={onQrBlockChange}
					onQrBlockLayerChange={onQrBlockLayerChange}
					onQrBlockLockToggle={onQrBlockLockToggle}
					biblioteca={biblioteca}
				/>
			</section>

			<section className="space-y-4">
				<h2 className="font-semibold">Pré-visualização</h2>
				<p className="text-sm text-[var(--muted)]">
					Mesmo motor de medição do PDF: o corpo da fonte é o maior que cabe na caixa e o
					texto que não couber segue em continuação identificada.
				</p>
				<div className="grid grid-cols-1 md:grid-cols-2 gap-8">
					{poems.map((poem, index) => (
						<PoemPreview
							key={poem.id}
							title={poem.title}
							subtitle={poem.subtitle}
							date={formatIsoDate(poem.date)}
							body={poem.body}
							blocks={poem.blocks}
							shapes={poem.shapes}
							imageBlocks={poem.imageBlocks}
							qrBlocks={poem.qrBlocks}
							background={poem.background ?? background}
							font={cover.titleFont}
							format={format}
							safetyMargin={safetyMargin}
							pageNumbers={pageNumbers}
							firstPage={starts[index] ?? 1}
							image={images[poem.id] ?? null}
							onBlocksChange={(next) => onBlocksChange(poem.id, next)}
							onShapesChange={(next) => onShapesChange(poem.id, next)}
							onImageBlocksChange={(next) => onImageBlocksChange(poem.id, next)}
							onQrBlocksChange={(next) => onQrBlocksChange(poem.id, next)}
							editable
						/>
					))}
				</div>
			</section>
		</div>
	);
}
