"use client";

import type { JSX } from "react";
import AvisoDeResolucao from "@/components/AvisoDeResolucao";
import CoverCard from "@/components/CoverCard";
import FontSelector from "@/components/FontSelector";
import IssueList from "@/components/IssueList";
import type { Cover, DraftIssue, PageImage, ZineFormat } from "@/domain";
import { IMAGE_ALT_MAX_LENGTH } from "@/domain";
import { useImageUrl } from "@/hooks/useImageUrl";
import type { FontId } from "@/lib/fonts";
import { FONTS } from "@/lib/fonts";
import { IMAGE_MAX_INPUT_BYTES_LABEL, IMAGE_MAX_PER_ZINE } from "@/lib/imagens/limits";
import { coverPrintResolution } from "@/lib/print-resolution";
import { previewPanelFor } from "@/lib/preview";

type Props = {
	cover: Cover;
	formattedDate: string;
	issues: DraftIssue[];
	image: PageImage | null;
	format: ZineFormat;
	onChange: (field: keyof Cover, value: string) => void;
	onImageChange: (file: File) => void;
	onImageDescriptionChange: (description: string) => void;
	onImageClear: () => void;
};

const INPUT_CLASS = `
	w-full
	bg-white dark:bg-zinc-900
	text-[var(--foreground)]
	border border-zinc-400 dark:border-zinc-600
	rounded-lg
	px-3 py-1.5
	focus:outline-none
	focus:ring-2
	focus:ring-[var(--purple-dark)]
	transition
`;

const REQUIRED_MARK = (
	<span className="text-red-600 dark:text-red-400" aria-hidden="true">
		{" "}*
	</span>
);

export default function CoverStep({
	cover,
	formattedDate,
	issues,
	image,
	format,
	onChange,
	onImageChange,
	onImageDescriptionChange,
	onImageClear,
}: Props): JSX.Element {
	const imageUrl = useImageUrl(image?.assetId ?? null);
	const painel = previewPanelFor(format);
	const resolucao = image ? coverPrintResolution(image, painel) : null;
	const fontes = FONTS.map((font) => ({
		id: font.id,
		label: font.label,
		className: font.className,
	}));

	return (
		<div className="space-y-4">
			<div className="grid gap-4 sm:grid-cols-2">
				<div className="space-y-1.5">
					<label className="text-sm font-semibold" htmlFor="cover-title">
						Título da capa{REQUIRED_MARK}
					</label>
					<input
						id="cover-title"
						type="text"
						required
						aria-required="true"
						className={INPUT_CLASS}
						placeholder="Digite o título"
						value={cover.title}
						onChange={(e) => onChange("title", e.target.value)}
					/>
					<FontSelector
						label="Fonte do título"
						value={cover.titleFont}
						onChange={(id: FontId) => onChange("titleFont", id)}
						options={fontes}
					/>
				</div>

				<div className="space-y-1.5">
					<label className="text-sm font-semibold" htmlFor="cover-author">
						Nome do autor(a){REQUIRED_MARK}
					</label>
					<input
						id="cover-author"
						type="text"
						required
						aria-required="true"
						className={INPUT_CLASS}
						placeholder="Digite o nome"
						value={cover.author}
						onChange={(e) => onChange("author", e.target.value)}
					/>
					<FontSelector
						label="Fonte do autor"
						value={cover.authorFont}
						onChange={(id: FontId) => onChange("authorFont", id)}
						options={fontes}
					/>
				</div>
			</div>

			<div className="space-y-1">
				<label className="text-sm font-semibold" htmlFor="cover-date">
					Data da capa{" "}
					<span className="font-normal text-[var(--muted)]">(opcional)</span>
				</label>
				<input
					id="cover-date"
					type="date"
					className={`${INPUT_CLASS} sm:max-w-[14rem]`}
					value={cover.date}
					onChange={(e) => onChange("date", e.target.value)}
				/>
				<p className="text-xs text-[var(--muted)]">
					Deixe em branco para publicar sem data na capa.
				</p>
			</div>

			<section className="space-y-2" aria-labelledby="cover-image-heading">
				<h2 id="cover-image-heading" className="text-sm font-semibold">
					Imagem de fundo{" "}
					<span className="font-normal text-[var(--muted)]">(opcional)</span>
				</h2>

				<div className="flex flex-col gap-4 sm:flex-row sm:items-start">
					<div className="space-y-2">
						<input
							id="cover-image"
							type="file"
							accept="image/png,image/jpeg"
							aria-label="Imagem de fundo da capa"
							className={`${INPUT_CLASS} cursor-pointer py-1 file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-[var(--accent-solid)] file:px-3 file:py-1 file:text-sm file:font-semibold file:text-white`}
							onChange={(e) => {
								const file = e.target.files?.[0];

								if (file) {
									onImageChange(file);
								}

								e.target.value = "";
							}}
						/>
						<p className="max-w-sm text-xs text-[var(--muted)]">
							PNG ou JPEG, até {IMAGE_MAX_INPUT_BYTES_LABEL} no original. A imagem é ajustada
							para impressão e fica salva no rascunho. O zine aceita até {IMAGE_MAX_PER_ZINE}{" "}
							imagens.
						</p>
						{image ? (
							<button
								type="button"
								onClick={onImageClear}
								className="text-xs text-[var(--muted)] underline hover:text-red-500 cursor-pointer"
							>
								Remover imagem
							</button>
						) : null}
					</div>

					{image ? (
						<div className="space-y-1">
							<label
								htmlFor="cover-image-description"
								className="text-sm font-semibold"
							>
								Descrição da imagem
							</label>
							<textarea
								id="cover-image-description"
								rows={2}
								maxLength={IMAGE_ALT_MAX_LENGTH}
								className={INPUT_CLASS}
								placeholder="Descreva o que aparece na imagem"
								value={image.alt}
								onChange={(e) => onImageDescriptionChange(e.target.value)}
							/>
							<p className="text-xs text-[var(--muted)]">
								Usada por leitores de tela e no PDF acessível.
							</p>
						</div>
					) : null}

					{imageUrl ? (
						<div className="w-full max-w-xs">
							<CoverCard
								cover={cover}
								formattedDate={formattedDate}
								imageUrl={imageUrl}
								imageAlt={image?.alt ?? null}
							/>
						</div>
					) : null}
				</div>

				<AvisoDeResolucao resolution={resolucao} />
			</section>

			<section className="space-y-1" aria-live="polite">
				<h2 className="text-sm font-semibold">Pendências desta etapa</h2>
				<IssueList issues={issues} emptyMessage="Capa pronta." />
			</section>
		</div>
	);
}
