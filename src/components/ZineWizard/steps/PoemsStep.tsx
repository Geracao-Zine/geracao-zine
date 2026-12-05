"use client";

import type { JSX } from "react";
import IssueList from "@/components/IssueList";
import SeletorDeCor from "@/components/SeletorDeCor";
import type {
	DraftIssue,
	ImageBlockPatch,
	PageField,
	PageImage,
	PoemPage,
	QrBlockPatch,
	ShapeBlockPatch,
	ShapeKind,
	TextBlockKind,
	ZineDoc,
	ZineFormat,
} from "@/domain";
import { IMAGE_MAX_PER_ZINE } from "@/lib/imagens/limits";
import type { BibliotecaDeBlocos } from "@/lib/blocos/types";
import PoemGrid from "./PoemGrid";

type Props = {
	doc: ZineDoc;
	poems: PoemPage[];
	issues: DraftIssue[];
	background: string;
	onBackgroundChange: (color: string) => void;
	onPoemBackgroundChange: (id: string, color: string) => void;
	onPoemBackgroundClear: (id: string) => void;
	onChange: (id: string, field: PageField, value: string) => void;
	onAdd: () => void;
	onMove: (id: string, direction: -1 | 1) => void;
	onRemove: (id: string) => void;
	images: Record<string, PageImage>;
	format: ZineFormat;
	safetyMargin: number;
	pageNumbers: boolean;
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
	onAddImageBlock: (id: string) => void;
	onRemoveImageBlock: (id: string, blockId: string) => void;
	onImageBlockChange: (id: string, blockId: string, patch: ImageBlockPatch) => void;
	onImageBlockLayerChange: (
		id: string,
		blockId: string,
		direction: "front" | "back"
	) => void;
	onImageBlockLockToggle: (id: string, blockId: string) => void;
	onAddQrBlock: (id: string) => void;
	onRemoveQrBlock: (id: string, blockId: string) => void;
	onQrBlockChange: (id: string, blockId: string, patch: QrBlockPatch) => void;
	onQrBlockLayerChange: (
		id: string,
		blockId: string,
		direction: "front" | "back"
	) => void;
	onQrBlockLockToggle: (id: string, blockId: string) => void;
	biblioteca: BibliotecaDeBlocos;
};

export default function PoemsStep({
	doc,
	poems,
	issues,
	background,
	onBackgroundChange,
	onPoemBackgroundChange,
	onPoemBackgroundClear,
	onChange,
	onAdd,
	onMove,
	onRemove,
	images,
	format,
	safetyMargin,
	pageNumbers,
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
	onAddImageBlock,
	onRemoveImageBlock,
	onImageBlockChange,
	onImageBlockLayerChange,
	onImageBlockLockToggle,
	onAddQrBlock,
	onRemoveQrBlock,
	onQrBlockChange,
	onQrBlockLayerChange,
	onQrBlockLockToggle,
	biblioteca,
}: Props): JSX.Element {
	const imagensUsadas = Object.keys(images).length;

	return (
		<div className="space-y-8">
			<section className="space-y-2" aria-live="polite">
				<h2 className="font-semibold">Pendências</h2>
				<IssueList issues={issues} emptyMessage="Todas as poesias estão prontas." />
			</section>

			<section className="space-y-3 rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800">
				<div>
					<h2 className="font-semibold">Cor de fundo do zine</h2>
					<p className="text-sm text-[var(--muted)]">
						Vale para a capa e para as poesias sem cor própria. Branco é o padrão e
						o que gasta menos tinta.
					</p>
				</div>
				<SeletorDeCor
					id="cor-de-fundo-do-zine"
					value={background}
					onChange={onBackgroundChange}
				/>
			</section>

			<section className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-zinc-200 px-4 py-3 text-sm dark:border-zinc-800">
				<span className="font-semibold">Imagens do zine</span>
				<span className="text-[var(--muted)]">
					{imagensUsadas} de {IMAGE_MAX_PER_ZINE}
				</span>
			</section>

			<PoemGrid
				doc={doc}
				poems={poems}
				background={background}
				onChange={onChange}
				onBackgroundChange={onPoemBackgroundChange}
				onBackgroundClear={onPoemBackgroundClear}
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
		</div>
	);
}
