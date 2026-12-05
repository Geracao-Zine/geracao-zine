"use client";

import type { JSX } from "react";
import PoemCard from "@/components/PoemCard";
import type {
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
import { positionOf } from "@/domain";
import type { BibliotecaDeBlocos } from "@/lib/blocos/types";

type Props = {
	doc: ZineDoc;
	poems: PoemPage[];
	background: string;
	onChange: (id: string, field: PageField, value: string) => void;
	onBackgroundChange: (id: string, color: string) => void;
	onBackgroundClear: (id: string) => void;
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

export default function PoemGrid({
	doc,
	poems,
	background,
	onChange,
	onBackgroundChange,
	onBackgroundClear,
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
	return (
		<div className="space-y-8">
			<div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
				<p className="text-[var(--muted)]">
					{poems.length === 1 ? "1 poesia no zine." : `${poems.length} poesias no zine.`}
				</p>
				<button
					type="button"
					onClick={onAdd}
					className="bg-[var(--purple-dark)] text-white px-6 py-2 rounded-full font-semibold hover:opacity-90 transition cursor-pointer"
				>
					➕ Adicionar poesia
				</button>
			</div>

			<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
				{poems.map((poem, index) => (
					<PoemCard
						key={poem.id}
						id={poem.id}
						title={poem.title}
						subtitle={poem.subtitle}
						date={poem.date}
						body={poem.body}
						background={poem.background ?? background}
						backgroundInherited={poem.background === undefined}
						onBackgroundChange={onBackgroundChange}
						onBackgroundClear={onBackgroundClear}
						position={positionOf(doc, poem.id)}
						canMoveUp={index > 0}
						canMoveDown={index < poems.length - 1}
						onChange={onChange}
						onMove={onMove}
						onRemove={onRemove}
						image={images[poem.id] ?? null}
						format={format}
						safetyMargin={safetyMargin}
						pageNumbers={pageNumbers}
						onImageChange={onImageChange}
						onImageTransform={onImageTransform}
						onImageClear={onImageClear}
						onImageDescriptionChange={onImageDescriptionChange}
						blocks={poem.blocks ?? []}
						onAddBlock={onAddBlock}
						onApplyTemplate={onApplyTemplate}
						onBlockTextChange={onBlockTextChange}
						onBlockRemove={onBlockRemove}
						onBlockLayerChange={onBlockLayerChange}
						onBlockLockToggle={onBlockLockToggle}
						shapes={poem.shapes ?? []}
						onAddShape={onAddShape}
						onRemoveShape={onRemoveShape}
						onShapeChange={onShapeChange}
						imageBlocks={poem.imageBlocks ?? []}
						onAddImageBlock={onAddImageBlock}
						onRemoveImageBlock={onRemoveImageBlock}
						onImageBlockChange={onImageBlockChange}
						onImageBlockLayerChange={onImageBlockLayerChange}
						onImageBlockLockToggle={onImageBlockLockToggle}
						qrBlocks={poem.qrBlocks ?? []}
						onAddQrBlock={onAddQrBlock}
						onRemoveQrBlock={onRemoveQrBlock}
						onQrBlockChange={onQrBlockChange}
						onQrBlockLayerChange={onQrBlockLayerChange}
						onQrBlockLockToggle={onQrBlockLockToggle}
						biblioteca={biblioteca}
					/>
				))}
			</div>
		</div>
	);
}
