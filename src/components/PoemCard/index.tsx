import type { JSX } from "react";
import AjusteDeImagem from "@/components/AjusteDeImagem";
import AvisoDeResolucao from "@/components/AvisoDeResolucao";
import type {
        ImageBlock,
        ImageBlockPatch,
        PageField,
        PageImage,
        QrBlock,
        QrBlockPatch,
        ShapeBlock,
        ShapeBlockPatch,
        ShapeKind,
        TextBlock,
        TextBlockKind,
        ZineFormat,
} from "@/domain";
import {
	IMAGE_ALT_MAX_LENGTH,
	MAX_SHAPE_THICKNESS,
	MIN_SHAPE_THICKNESS,
	QR_LABEL_MAX_LENGTH,
	QR_URL_MAX_LENGTH,
	qrUrlFrom,
	shapeLabel,
} from "@/domain";
import SeletorDeCor from "@/components/SeletorDeCor";
import { useImageUrl } from "@/hooks/useImageUrl";
import { useConfirmar } from "@/components/Confirmar";
import Dica from "@/components/Dica";
import { poemPrintResolution } from "@/lib/print-resolution";
import { previewPanelFor } from "@/lib/preview";
import { imageBoxFor } from "@/lib/image-adjust";
import type { BibliotecaDeBlocos } from "@/lib/blocos/types";

type Props = {
	id: string;
	title: string;
	subtitle: string;
	date: string;
	body: string;
	background: string;
	backgroundInherited: boolean;
	onBackgroundChange: (id: string, color: string) => void;
	onBackgroundClear: (id: string) => void;
	position: number;
	canMoveUp: boolean;
	canMoveDown: boolean;
	onChange: (id: string, field: PageField, value: string) => void;
	/** Imagem do painel, ou null quando a pagina e so texto. */
	image: PageImage | null;
	/** Formato escolhido: define o painel em que a imagem sera impressa. */
	format: ZineFormat;
	/** Margem de seguranca do PDF, em pontos. */
	safetyMargin: number;
	/** Numera os paineis, como o PDF faz quando a opcao esta ligada. */
	pageNumbers: boolean;
	onImageChange: (id: string, file: File) => void;
	onImageTransform: (id: string, patch: Partial<PageImage>) => void;
	onImageDescriptionChange: (id: string, description: string) => void;
	onImageClear: (id: string) => void;
	onMove: (id: string, direction: -1 | 1) => void;
	onRemove: (id: string) => void;
	blocks: TextBlock[];
	shapes: ShapeBlock[];
	imageBlocks: ImageBlock[];
	qrBlocks: QrBlock[];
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

const FIELD_CLASS = "bg-transparent outline-none w-full focus:border-purple-600";

export default function PoemCard({
	id,
	title,
	subtitle,
	date,
	body,
	background,
	backgroundInherited,
	onBackgroundChange,
	onBackgroundClear,
	position,
	canMoveUp,
	canMoveDown,
	onChange,
	onMove,
	onRemove,
	image,
	format,
	safetyMargin,
	pageNumbers,
	onImageChange,
	onImageTransform,
	onImageDescriptionChange,
	onImageClear,
	blocks,
	onAddBlock,
	onApplyTemplate,
	onBlockTextChange,
	onBlockRemove,
	onBlockLayerChange,
	onBlockLockToggle,
	shapes,
	imageBlocks,
	qrBlocks,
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
	const confirmar = useConfirmar();
	const podeSalvarNaBiblioteca = blocks.length + shapes.length > 0;

	const aplicarExemplo = async (): Promise<void> => {
		if (blocks.length > 0) {
			const confirmado = await confirmar({
				titulo: "Substituir os blocos atuais pelo layout de exemplo?",
				descricao: "Os blocos que você posicionou nesta poesia serão substituídos.",
				confirmar: "Substituir",
				perigoso: true,
			});

			if (!confirmado) {
				return;
			}
		}

		await onApplyTemplate(id);
	};

	const excluirDaBiblioteca = async (
		blocoId: string,
		nome: string
	): Promise<void> => {
		const confirmado = await confirmar({
			titulo: `Excluir “${nome}” da biblioteca?`,
			descricao: "Os zines que já usam este conjunto não serão alterados.",
			confirmar: "Excluir",
			perigoso: true,
		});

		if (confirmado) {
			await biblioteca.onExcluir(blocoId);
		}
	};

	const thumbnail = useImageUrl(image?.assetId ?? null);
	const painel = previewPanelFor(format);
	const resolucao = image && blocks.length === 0
		? poemPrintResolution(image, painel, safetyMargin, pageNumbers)
		: null;

	return (
		<article className="bg-white dark:bg-zinc-900 shadow-xl rounded-2xl min-h-[28rem] border border-zinc-200 dark:border-zinc-800 flex flex-col p-6 relative">
			<div className="absolute top-3 right-3 flex items-center gap-1">
				<button
					type="button"
					onClick={() => onMove(id, -1)}
					disabled={!canMoveUp}
					aria-label={`Mover a poesia ${position} para cima`}
					className="text-[var(--muted)] hover:text-[var(--accent)] transition disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
				>
					↑
				</button>
				<button
					type="button"
					onClick={() => onMove(id, 1)}
					disabled={!canMoveDown}
					aria-label={`Mover a poesia ${position} para baixo`}
					className="text-[var(--muted)] hover:text-[var(--accent)] transition disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
				>
					↓
				</button>
				<button
					type="button"
					onClick={() => onRemove(id)}
					aria-label={`Remover a poesia ${position}`}
					className="text-[var(--muted)] hover:text-red-500 transition cursor-pointer"
				>
					❌
				</button>
			</div>

			<label className="sr-only" htmlFor={`poem-title-${id}`}>
				Título da página {position}
			</label>
			<input
				id={`poem-title-${id}`}
				type="text"
				placeholder="Título (opcional)"
				value={title}
				onChange={(e) => onChange(id, "title", e.target.value)}
				className={`text-xl font-semibold border-b border-zinc-400 dark:border-zinc-600 dark:border-zinc-600 mb-2 pb-2 pr-16 ${FIELD_CLASS}`}
			/>

			<label className="sr-only" htmlFor={`poem-subtitle-${id}`}>
				Subtítulo da página {position}
			</label>
			<input
				id={`poem-subtitle-${id}`}
				type="text"
				placeholder="Subtítulo (opcional)"
				value={subtitle}
				onChange={(e) => onChange(id, "subtitle", e.target.value)}
				className={`text-sm font-medium text-[var(--muted)] mb-2 ${FIELD_CLASS}`}
			/>

			<label className="sr-only" htmlFor={`poem-date-${id}`}>
				Data da página {position}
			</label>
			<input
				id={`poem-date-${id}`}
				type="date"
				value={date}
				onChange={(e) => onChange(id, "date", e.target.value)}
				className={`text-xs text-[var(--muted)] mb-4 ${FIELD_CLASS}`}
			/>

			<label className="sr-only" htmlFor={`poem-text-${id}`}>
				Texto da página {position}
			</label>
			<textarea
				id={`poem-text-${id}`}
				placeholder="Escreva sua poesia aqui..."
				value={body}
				onChange={(e) => onChange(id, "body", e.target.value)}
				className={`min-h-24 flex-1 resize-none text-sm leading-relaxed ${FIELD_CLASS}`}
			/>

			{blocks.length === 0 &&
			shapes.length === 0 &&
			imageBlocks.length === 0 &&
			qrBlocks.length === 0 &&
			!title.trim() &&
			!subtitle.trim() &&
			!date &&
			!body.trim() ? (
				<p className="mt-3 rounded-xl border border-dashed border-zinc-300 p-3 text-xs text-[var(--muted)] dark:border-zinc-600">
					Página em branco. Adicione um bloco de título, de texto ou uma forma para começar.
				</p>
			) : null}

			<details className="mt-3 text-xs">
				<summary className="cursor-pointer font-semibold text-[var(--muted)] hover:text-[var(--accent)]">
					Blocos posicionados ({blocks.length + imageBlocks.length})
				</summary>

				<div className="mt-2 flex flex-wrap gap-2">
					<button
						type="button"
						onClick={() => onAddBlock(id, "title")}
						className="rounded-full border border-zinc-400 dark:border-zinc-600 px-3 py-1 font-semibold hover:border-[var(--purple)] cursor-pointer dark:border-zinc-600"
					>
						+ Título
					</button>
					<button
						type="button"
						onClick={() => onAddBlock(id, "text")}
						className="rounded-full border border-zinc-400 dark:border-zinc-600 px-3 py-1 font-semibold hover:border-[var(--purple)] cursor-pointer dark:border-zinc-600"
					>
						+ Texto
					</button>
					<Dica
						rotulo={
							image
								? ""
								: "Adicione uma imagem à página para inseri-la no layout"
						}
					>
						<span className={image ? "inline-flex" : "inline-flex cursor-not-allowed"}>
							<button
								type="button"
								onClick={() => onAddImageBlock(id)}
								disabled={!image}
								className="rounded-full border border-zinc-400 px-3 py-1 font-semibold hover:border-[var(--purple)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer dark:border-zinc-600"
							>
								+ Imagem
							</button>
						</span>
					</Dica>
					{/* O botao fica desabilitado com imagem, e elemento desabilitado nao
					    dispara evento: o span por fora e quem recebe o ponteiro da dica. */}
					<Dica rotulo={image ? "Remova a imagem para usar o layout de exemplo" : ""}>
						<span className={image ? "inline-flex cursor-not-allowed" : "inline-flex"}>
							<button
								type="button"
								onClick={() => {
									void aplicarExemplo();
								}}
								disabled={Boolean(image)}
								className="rounded-full border border-[var(--purple)] px-3 py-1 font-semibold text-[var(--accent)] hover:bg-[var(--purple)] hover:text-white disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
							>
								{blocks.length > 0
									? "Reaplicar layout de exemplo"
									: "Aplicar layout de exemplo"}
							</button>
						</span>
					</Dica>
				</div>
				<p className="mt-2 text-[var(--muted)]">
					Parte do layout automático desta dobra e deixa os blocos editáveis.
					{image ? " Disponível apenas em páginas sem imagem." : ""}
				</p>

				{blocks.length > 0 ? (
					<>
						<p className="mt-2 text-[var(--muted)]">
							Esta página usa os blocos abaixo; os campos de texto acima são ignorados.
						</p>
						<div className="mt-2 max-h-56 space-y-2 overflow-auto pr-1">
							{blocks.map((block) => (
								<div
									key={block.id}
									className="rounded-lg border border-zinc-200 p-2 dark:border-zinc-600"
								>
									<div className="flex flex-wrap items-center justify-between gap-2">
										<span className="font-semibold text-[var(--muted)]">
											{block.kind === "title" ? "Título" : "Texto"}
											{block.locked ? " · travado" : ""}
										</span>
										<div className="flex items-center gap-2">
											<button
												type="button"
												onClick={() => onBlockLayerChange(id, block.id, "back")}
												aria-label="Enviar bloco para trás"
												className="text-[var(--muted)] hover:text-[var(--accent)] cursor-pointer"
											>
												Trás
											</button>
											<button
												type="button"
												onClick={() => onBlockLayerChange(id, block.id, "front")}
												aria-label="Trazer bloco para frente"
												className="text-[var(--muted)] hover:text-[var(--accent)] cursor-pointer"
											>
												Frente
											</button>
											<button
												type="button"
												onClick={() => onBlockLockToggle(id, block.id)}
												aria-pressed={block.locked}
												className="text-[var(--muted)] hover:text-[var(--accent)] cursor-pointer"
											>
												{block.locked ? "Destravar" : "Travar"}
											</button>
											<button
												type="button"
												onClick={() => onBlockRemove(id, block.id)}
												aria-label={`Remover bloco de ${block.kind === "title" ? "título" : "texto"}`}
												className="text-[var(--muted)] hover:text-red-500 cursor-pointer"
											>
												Remover
											</button>
										</div>
									</div>
									<label className="sr-only" htmlFor={`block-${id}-${block.id}`}>
										Conteúdo do bloco
									</label>
									<textarea
										id={`block-${id}-${block.id}`}
										rows={2}
										value={block.text}
										onChange={(e) =>
											onBlockTextChange(id, block.id, e.target.value)
										}
										placeholder="Escreva aqui..."
										className={`mt-1 resize-none text-sm leading-relaxed ${FIELD_CLASS}`}
									/>
								</div>
							))}
						</div>
					</>
				) : null}

				{imageBlocks.length > 0 ? (
					<div className="mt-2 max-h-56 space-y-2 overflow-auto pr-1">
						{imageBlocks.map((block) => (
							<div
								key={block.id}
								className="rounded-lg border border-zinc-200 p-2 dark:border-zinc-600"
							>
								<div className="flex flex-wrap items-center justify-between gap-2">
									<span className="font-semibold text-[var(--muted)]">
										Imagem{block.locked ? " · travado" : ""}
									</span>
									<div className="flex items-center gap-2">
										<button
											type="button"
											onClick={() =>
												onImageBlockLayerChange(id, block.id, "back")
											}
											aria-label="Enviar imagem para trás"
											className="text-[var(--muted)] hover:text-[var(--accent)] cursor-pointer"
										>
											Trás
										</button>
										<button
											type="button"
											onClick={() =>
												onImageBlockLayerChange(id, block.id, "front")
											}
											aria-label="Trazer imagem para frente"
											className="text-[var(--muted)] hover:text-[var(--accent)] cursor-pointer"
										>
											Frente
										</button>
										<button
											type="button"
											onClick={() => onImageBlockLockToggle(id, block.id)}
											aria-pressed={block.locked}
											className="text-[var(--muted)] hover:text-[var(--accent)] cursor-pointer"
										>
											{block.locked ? "Destravar" : "Travar"}
										</button>
										<button
											type="button"
											onClick={() => onRemoveImageBlock(id, block.id)}
											aria-label="Remover imagem do layout"
											className="text-[var(--muted)] hover:text-red-500 cursor-pointer"
										>
											Remover
										</button>
									</div>
								</div>
								<AjusteDeImagem
									image={block}
									imageUrl={thumbnail}
									box={{ width: block.width, height: block.height }}
									onChange={(patch) => onImageBlockChange(id, block.id, patch)}
								/>
							</div>
						))}
					</div>
				) : null}
			</details>

			<details className="mt-3 text-xs">
				<summary className="cursor-pointer font-semibold text-[var(--muted)] hover:text-[var(--accent)]">
					Arquivos e links ({qrBlocks.length})
				</summary>

				<div className="mt-2 flex flex-wrap gap-2">
					<button
						type="button"
						onClick={() => onAddQrBlock(id)}
						className="rounded border border-zinc-300 px-2 py-1 hover:border-purple-600 cursor-pointer dark:border-zinc-600"
					>
						+ Arquivo
					</button>
				</div>

				<p className="mt-2 leading-relaxed text-[var(--muted)]">
					No papel, o QR code abre o link. No PDF digital, o mesmo link também
					vai como anexo. O arquivo original não é embutido.
				</p>

				{qrBlocks.length > 0 ? (
					<div className="mt-2 max-h-56 space-y-2 overflow-auto pr-1">
						{qrBlocks.map((block) => {
							const link = qrUrlFrom(block.url);

							return (
								<div
									key={block.id}
									className="rounded-lg border border-zinc-200 p-2 dark:border-zinc-600"
								>
									<div className="flex flex-wrap items-center justify-between gap-2">
										<span className="font-semibold text-[var(--muted)]">
											Arquivo{block.locked ? " · travado" : ""}
										</span>
										<div className="flex items-center gap-2">
											<button
												type="button"
												onClick={() =>
													onQrBlockLayerChange(id, block.id, "back")
												}
												aria-label="Enviar arquivo para trás"
												className="text-[var(--muted)] hover:text-[var(--accent)] cursor-pointer"
											>
												Trás
											</button>
											<button
												type="button"
												onClick={() =>
													onQrBlockLayerChange(id, block.id, "front")
												}
												aria-label="Trazer arquivo para frente"
												className="text-[var(--muted)] hover:text-[var(--accent)] cursor-pointer"
											>
												Frente
											</button>
											<button
												type="button"
												onClick={() => onQrBlockLockToggle(id, block.id)}
												aria-pressed={block.locked}
												className="text-[var(--muted)] hover:text-[var(--accent)] cursor-pointer"
											>
												{block.locked ? "Destravar" : "Travar"}
											</button>
											<button
												type="button"
												onClick={() => onRemoveQrBlock(id, block.id)}
												aria-label="Remover arquivo do layout"
												className="text-[var(--muted)] hover:text-red-500 cursor-pointer"
											>
												Remover
											</button>
										</div>
									</div>

									<label
										className="mt-2 block text-[var(--muted)]"
										htmlFor={`qr-label-${id}-${block.id}`}
									>
										Texto abaixo do QR code
									</label>
									<input
										id={`qr-label-${id}-${block.id}`}
										maxLength={QR_LABEL_MAX_LENGTH}
										value={block.label}
										onChange={(e) =>
											onQrBlockChange(id, block.id, { label: e.target.value })
										}
										placeholder="Ex.: Ouça o poema"
										className={`mt-1 w-full rounded border border-zinc-200 px-2 py-1 text-sm dark:border-zinc-600 ${FIELD_CLASS}`}
									/>

									<label
										className="mt-2 block text-[var(--muted)]"
										htmlFor={`qr-url-${id}-${block.id}`}
									>
										Link público
									</label>
									<input
										id={`qr-url-${id}-${block.id}`}
										type="url"
										maxLength={QR_URL_MAX_LENGTH}
										value={block.url}
										onChange={(e) =>
											onQrBlockChange(id, block.id, { url: e.target.value })
										}
										placeholder="https://..."
										aria-invalid={!link}
										aria-describedby={`qr-url-${id}-${block.id}-aviso`}
										className={`mt-1 w-full rounded border px-2 py-1 text-sm dark:border-zinc-600 ${FIELD_CLASS} ${link ? "border-zinc-200" : "border-red-400"}`}
									/>
									<p
										id={`qr-url-${id}-${block.id}-aviso`}
										className={link ? "mt-1 text-[var(--muted)]" : "mt-1 text-red-600"}
									>
										{link
											? `O QR code aponta para ${link}.`
											: "Informe um link http ou https para gerar o QR code."}
									</p>
								</div>
							);
						})}
					</div>
				) : null}
			</details>

			<details className="mt-3 text-xs">
				<summary className="cursor-pointer font-semibold text-[var(--muted)] hover:text-[var(--accent)]">
					Formas ({shapes.length})
				</summary>

				<div className="mt-2 flex flex-wrap gap-2">
					<button
						type="button"
						onClick={() => onAddShape(id, "line")}
						className="rounded-full border border-zinc-400 dark:border-zinc-600 px-3 py-1 font-semibold hover:border-[var(--purple)] cursor-pointer dark:border-zinc-600"
					>
						+ Linha
					</button>
					<button
						type="button"
						onClick={() => onAddShape(id, "rect")}
						className="rounded-full border border-zinc-400 dark:border-zinc-600 px-3 py-1 font-semibold hover:border-[var(--purple)] cursor-pointer dark:border-zinc-600"
					>
						+ Retângulo
					</button>
					<button
						type="button"
						onClick={() => onAddShape(id, "arc")}
						className="rounded-full border border-zinc-400 dark:border-zinc-600 px-3 py-1 font-semibold hover:border-[var(--purple)] cursor-pointer dark:border-zinc-600"
					>
						+ Arco
					</button>
				</div>

				{shapes.length > 0 ? (
					<div className="mt-2 max-h-56 space-y-2 overflow-auto pr-1">
						{shapes.map((shape) => (
							<div
								key={shape.id}
								className="rounded-lg border border-zinc-200 p-2 dark:border-zinc-600"
							>
								<div className="flex items-center justify-between gap-2">
									<span className="font-semibold text-[var(--muted)]">{shapeLabel(shape.kind)}</span>
									<button
										type="button"
										onClick={() => onRemoveShape(id, shape.id)}
										aria-label={`Remover ${shapeLabel(shape.kind)}`}
										className="text-[var(--muted)] hover:text-red-500 cursor-pointer"
									>
										Remover
									</button>
								</div>
								<div className="mt-1 flex flex-wrap items-center gap-3">
									<label className="flex items-center gap-1">
										Espessura
										<input
											type="number"
											min={MIN_SHAPE_THICKNESS}
											max={MAX_SHAPE_THICKNESS}
											step={0.25}
											value={shape.thickness}
											onChange={(event) =>
												onShapeChange(id, shape.id, {
													thickness: Number(event.target.value),
												})
											}
											className="w-14 rounded border border-zinc-400 dark:border-zinc-600 px-1 py-0.5 dark:border-zinc-600"
										/>
									</label>
									<label className="flex items-center gap-1">
										Cor
										<input
											type="range"
											min={0}
											max={1}
											step={0.05}
											value={shape.color}
											onChange={(event) =>
												onShapeChange(id, shape.id, {
													color: Number(event.target.value),
												})
											}
											className="w-20"
										/>
									</label>
								</div>
							</div>
						))}
					</div>
				) : null}
			</details>

			<details className="mt-3 text-xs">
				<summary className="cursor-pointer font-semibold text-[var(--muted)] hover:text-[var(--accent)]">
					Biblioteca de blocos ({biblioteca.blocos.length})
				</summary>

				{!biblioteca.autenticado ? (
					<p className="mt-2 text-[var(--muted)]">
						Entre na sua conta para salvar um conjunto e reutilizar em outro zine.
					</p>
				) : (
					<>
						<div className="mt-2">
							<button
								type="button"
								onClick={() => {
									void biblioteca.onSalvar(id);
								}}
								disabled={!podeSalvarNaBiblioteca}
								className="rounded-full border border-[var(--purple)] px-3 py-1 font-semibold text-[var(--accent)] hover:bg-[var(--purple)] hover:text-white disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
							>
								Salvar blocos desta página
							</button>
							<p className="mt-2 text-[var(--muted)]">
								Guarda os blocos e as formas posicionados aqui. Inserir em outra página
								cria uma cópia, sem alterar o conjunto salvo.
							</p>
						</div>

						{biblioteca.erro ? (
							<p className="mt-2 text-red-600 dark:text-red-400" role="alert">
								{biblioteca.erro}{" "}
								<button
									type="button"
									onClick={() => {
										void biblioteca.onRecarregar();
									}}
									className="underline cursor-pointer"
								>
									Tentar de novo
								</button>
							</p>
						) : null}

						{biblioteca.carregando ? (
							<p className="mt-2 text-[var(--muted)]">Carregando biblioteca...</p>
						) : biblioteca.blocos.length === 0 ? (
							<p className="mt-2 text-[var(--muted)]">
								Nenhum conjunto salvo ainda.
							</p>
						) : (
							<div className="mt-2 max-h-56 space-y-2 overflow-auto pr-1">
								{biblioteca.blocos.map((bloco) => (
									<div
										key={bloco.id}
										className="rounded-lg border border-zinc-200 p-2 dark:border-zinc-600"
									>
										<div className="flex flex-wrap items-center justify-between gap-2">
											<span className="font-semibold text-[var(--muted)]">
												{bloco.name}
											</span>
											<div className="flex items-center gap-2">
												<button
													type="button"
													onClick={() => {
														void biblioteca.onInserir(id, bloco.id);
													}}
													className="text-[var(--muted)] hover:text-[var(--accent)] cursor-pointer"
												>
													Inserir
												</button>
												<button
													type="button"
													onClick={() => {
														void excluirDaBiblioteca(bloco.id, bloco.name);
													}}
													className="text-[var(--muted)] hover:text-red-500 cursor-pointer"
												>
													Excluir
												</button>
											</div>
										</div>
										<p className="mt-1 text-[var(--muted)]">
											{bloco.content.blocks.length}{" "}
											{bloco.content.blocks.length === 1 ? "bloco" : "blocos"}
											{bloco.content.shapes.length > 0
												? ` · ${bloco.content.shapes.length} ${
														bloco.content.shapes.length === 1
															? "forma"
															: "formas"
													}`
												: ""}
										</p>
									</div>
								))}
							</div>
						)}
					</>
				)}
			</details>

			<details className="mt-3 text-xs">
				<summary className="cursor-pointer font-semibold text-[var(--muted)] hover:text-[var(--accent)]">
					Cor de fundo {backgroundInherited ? "· do zine" : "· própria"}
				</summary>
				<div className="mt-2 space-y-2">
					<p className="text-[var(--muted)]">
						{backgroundInherited
							? "Esta página usa a cor definida para o zine."
							: "Esta página tem uma cor própria e não acompanha a cor do zine."}
					</p>
					<SeletorDeCor
						id={`poem-background-${id}`}
						value={background}
						onChange={(color) => onBackgroundChange(id, color)}
						onClear={
							backgroundInherited
								? undefined
								: () => onBackgroundClear(id)
						}
					/>
				</div>
			</details>

			<div className="flex items-center gap-2 mt-3">
			<input
				id={`poem-image-${id}`}
				type="file"
				accept="image/png,image/jpeg"
				aria-label={`Imagem da página ${position}`}
				className="cursor-pointer text-xs text-[var(--muted)] file:mr-2 file:cursor-pointer file:rounded-md file:border-0 file:bg-[var(--accent-solid)] file:px-2 file:py-1 file:text-xs file:font-semibold file:text-white"
				onChange={(e) => {
					const file = e.target.files?.[0];

					if (file) {
						onImageChange(id, file);
					}

					// Limpa a selecao para o mesmo arquivo poder ser escolhido de novo.
					e.target.value = "";
				}}
			/>

			{/* Miniatura decorativa: os bytes sao um blob local e o `next/image`
			    nao teria o que otimizar, so um carregador a mais. */}
			{image && thumbnail ? (
				<>
				<div
					aria-hidden="true"
					className="h-8 w-8 rounded border border-zinc-200 dark:border-zinc-600 bg-cover bg-center"
					style={{ backgroundImage: `url(${thumbnail})` }}
				/>
				<button
					type="button"
					onClick={() => onImageClear(id)}
					aria-label={`Remover a imagem da página ${position}`}
					className="text-xs text-[var(--muted)] hover:text-red-500 transition cursor-pointer"
				>
					Remover imagem
				</button>
				</>
			) : null}
		</div>

		{image ? (
			<div className="mt-2 space-y-1">
				<label
					htmlFor={`poem-image-description-${id}`}
					className="text-xs font-semibold text-[var(--muted)]"
				>
					Descrição da imagem
				</label>
				<textarea
					id={`poem-image-description-${id}`}
					rows={2}
					maxLength={IMAGE_ALT_MAX_LENGTH}
					className="w-full rounded border border-zinc-300 bg-white px-2 py-1 text-xs dark:border-zinc-600 dark:bg-zinc-900"
					placeholder="Descreva o que aparece na imagem"
					value={image.alt}
					onChange={(e) => onImageDescriptionChange(id, e.target.value)}
				/>
			</div>
		) : null}

		{image && blocks.length === 0 && imageBlocks.length === 0 ? (
			<AjusteDeImagem
				image={image}
				imageUrl={thumbnail}
				box={imageBoxFor(painel.width, painel.height, safetyMargin, pageNumbers)}
				onChange={(patch) => onImageTransform(id, patch)}
			/>
		) : null}

		<AvisoDeResolucao resolution={resolucao} />

		<div className="text-center text-xs text-[var(--muted)] mt-4">{position}</div>
		</article>
	);
}
