"use client";

import type { JSX } from "react";
import AvisoMigracao from "@/components/AvisoMigracao";
import IssueList from "@/components/IssueList";
import SalvarNaContaBotao from "@/components/SalvarNaConta";
import { useSession } from "@/hooks/useSession";
import StepNav from "@/components/StepNav";
import { useZineEditor } from "@/hooks/useZineEditor";
import { useBibliotecaDeBlocos } from "@/hooks/useBibliotecaDeBlocos";
import { useConfirmar } from "@/components/Confirmar";
import { toast } from "@/components/Aviso";
import type { BibliotecaDeBlocos } from "@/lib/blocos/types";
import type { Cover, ZineStep } from "@/domain";
import {
	SAVED_BLOCK_NAME_MAX_LENGTH,
	STEPS,
	insertSavedBlock,
	positionOf,
	savedBlockContentFromPage,
	stepIndex,
} from "@/domain";
import CoverStep from "./steps/CoverStep";
import PoemsStep from "./steps/PoemsStep";
import PrintStep from "./steps/PrintStep";
import ReviewStep from "./steps/ReviewStep";

type Props = {
	initialStep?: ZineStep;
	/** Campos vindos da URL antiga; so valem quando nao ha rascunho salvo. */
	seedCover?: Cover;
	/** Zine da conta a abrir; ausente significa rascunho local. */
	zineId?: string;
};

export default function ZineWizard({
	initialStep = "cover",
	seedCover,
	zineId,
}: Props): JSX.Element {
	const editor = useZineEditor(seedCover, initialStep, zineId);
	const { sessao } = useSession();
	const autenticado = sessao.status === "autenticado";
	const confirmar = useConfirmar();
	const bibliotecaHook = useBibliotecaDeBlocos(autenticado);

	const nomeDoConjunto = (poemId: string): string => {
		const poema = editor.poems.find((candidato) => candidato.id === poemId);
		const titulo = poema?.title.trim();

		return (titulo || `Página ${poema ? positionOf(editor.doc, poema.id) : 1}`).slice(
			0,
			SAVED_BLOCK_NAME_MAX_LENGTH
		);
	};

	const salvarBlocos = async (poemId: string): Promise<void> => {
		if (!autenticado) {
			toast.info("Entre na sua conta para salvar blocos na biblioteca.");
			return;
		}

		const poema = editor.poems.find((candidato) => candidato.id === poemId);
		const content = poema
			? savedBlockContentFromPage(poema.blocks, poema.shapes)
			: null;

		if (!content) {
			toast.info("Adicione pelo menos um bloco ou uma forma antes de salvar.");
			return;
		}

		const resultado = await bibliotecaHook.salvar(nomeDoConjunto(poemId), content);

		if (resultado.ok) {
			toast.success(`“${resultado.bloco.name}” salvo na biblioteca de blocos.`);
		} else {
			toast.error(resultado.motivo);
		}
	};

	const inserirBlocos = async (
		poemId: string,
		blocoId: string
	): Promise<void> => {
		const bloco = bibliotecaHook.blocos.find((candidato) => candidato.id === blocoId);
		const poema = editor.poems.find((candidato) => candidato.id === poemId);

		if (!bloco || !poema) {
			return;
		}

		const resultado = insertSavedBlock(
			bloco.content,
			poema.blocks ?? [],
			poema.shapes ?? []
		);

		editor.changePoemBlocks(poemId, resultado.blocks);
		editor.changePoemShapes(poemId, resultado.shapes);
		toast.success(`“${bloco.name}” inserido nesta página.`);
	};

	const excluirBloco = async (blocoId: string): Promise<void> => {
		const resultado = await bibliotecaHook.excluir(blocoId);

		if (resultado.ok) {
			toast.success("Bloco removido da biblioteca.");
		} else {
			toast.error(resultado.motivo);
		}
	};

	const biblioteca: BibliotecaDeBlocos = {
		autenticado,
		blocos: bibliotecaHook.blocos,
		carregando: bibliotecaHook.carregando,
		erro: bibliotecaHook.erro,
		onSalvar: salvarBlocos,
		onInserir: inserirBlocos,
		onExcluir: excluirBloco,
		onRecarregar: bibliotecaHook.recarregar,
	};

	const askRemove = async (id: string): Promise<void> => {
		const poem = editor.poems.find((candidate) => candidate.id === id);
		const label = poem?.title.trim() ? `“${poem.title.trim()}”` : "esta poesia";

		const confirmado = await confirmar({
			titulo: `Remover ${label}?`,
			descricao: "O texto será perdido.",
			confirmar: "Remover",
			perigoso: true,
		});

		if (confirmado) {
			editor.removePoem(id);
		}
	};

	const askReset = async (): Promise<void> => {
		const confirmado = await confirmar({
			titulo: "Começar um novo zine?",
			descricao: "O rascunho atual será apagado.",
			confirmar: "Começar um novo",
			perigoso: true,
		});

		if (confirmado) {
			editor.reset();
		}
	};

	const last = editor.stepNumber >= editor.totalSteps;
	const first = editor.stepNumber <= 1;
	const step = STEPS[stepIndex(editor.step)];
	const tituloDaCapa = editor.cover.title.trim();

	return (
		<main className="min-h-[var(--altura-conteudo)] bg-[var(--background)] text-[var(--foreground)]">
			<section className="max-w-5xl mx-auto px-6 py-6 space-y-5">
				<header className="text-center space-y-1">
					<h1 className="text-3xl font-bold break-words">
						{tituloDaCapa ? (
							tituloDaCapa
						) : (
							<>
								Configure seu{" "}
								<span className="text-[var(--accent)]">Zine</span>
							</>
						)}
					</h1>
					<p className="text-[var(--muted)]">
						Etapa {editor.stepNumber} de {editor.totalSteps} — {step.label}
					</p>
					<SalvarNaContaBotao conta={editor.conta} autenticado={autenticado} />
				</header>

				<AvisoMigracao migracao={editor.migracao} />

				<StepNav
					current={editor.step}
					statusOf={editor.statusOf}
					canOpen={editor.canOpen}
					onSelect={editor.goToStep}
				/>

				{!editor.ready ? (
					<p className="text-center text-[var(--muted)]">Carregando rascunho...</p>
				) : (
					<div className="rounded-2xl bg-white/70 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800 p-4 md:p-6">
						{editor.step === "cover" ? (
							<CoverStep
								cover={editor.cover}
								formattedDate={editor.formattedDate}
								issues={editor.issuesOf("cover")}
								image={editor.coverImage}
								format={editor.format}
								onChange={editor.setCoverField}
								onImageChange={editor.setCoverImage}
								onImageClear={editor.clearCoverImage}
								onImageDescriptionChange={editor.setCoverImageDescription}
							/>
						) : null}

						{editor.step === "poems" ? (
							<PoemsStep
								doc={editor.doc}
								poems={editor.poems}
								issues={editor.issuesOf("poems")}
								background={editor.background}
								onBackgroundChange={editor.setBackground}
								onPoemBackgroundChange={editor.setPoemBackground}
								onPoemBackgroundClear={editor.clearPoemBackground}
								onChange={editor.changeField}
								onAdd={editor.addPoem}
								onMove={editor.movePoem}
								onRemove={askRemove}
								images={editor.images}
								format={editor.format}
								safetyMargin={editor.safetyMarginPt}
								pageNumbers={editor.pageNumbers}
								onImageChange={editor.setPoemImage}
								onImageTransform={editor.setPoemImageTransform}
								onImageClear={editor.clearPoemImage}
								onImageDescriptionChange={editor.setPoemImageDescription}
								onAddBlock={editor.addPoemBlock}
								onApplyTemplate={editor.applyPoemTemplate}
								onBlockTextChange={editor.changePoemBlockText}
								onBlockRemove={editor.removePoemBlock}
								onBlockLayerChange={editor.movePoemBlockLayer}
								onBlockLockToggle={editor.togglePoemBlockLock}
								onAddShape={editor.addPoemShape}
								onRemoveShape={editor.removePoemShape}
								onShapeChange={editor.changePoemShape}
								onAddImageBlock={editor.addPoemImageBlock}
								onRemoveImageBlock={editor.removePoemImageBlock}
								onImageBlockChange={editor.changePoemImageBlock}
								onImageBlockLayerChange={editor.movePoemImageBlockLayer}
								onImageBlockLockToggle={editor.togglePoemImageBlockLock}
								onAddQrBlock={editor.addPoemQrBlock}
								onRemoveQrBlock={editor.removePoemQrBlock}
								onQrBlockChange={editor.changePoemQrBlock}
								onQrBlockLayerChange={editor.movePoemQrBlockLayer}
								onQrBlockLockToggle={editor.togglePoemQrBlockLock}
								biblioteca={biblioteca}
							/>
						) : null}

						{editor.step === "review" ? (
							<ReviewStep
								cover={editor.cover}
								formattedDate={editor.formattedDate}
								doc={editor.doc}
								background={editor.background}
								format={editor.format}
								safetyMargin={editor.safetyMarginPt}
								pageNumbers={editor.pageNumbers}
								font={editor.cover.titleFont}
								poems={editor.poems}
								issues={editor.issues}
								diagrammable={editor.diagrammable}
								onChange={editor.changeField}
								onBackgroundChange={editor.setPoemBackground}
								onBackgroundClear={editor.clearPoemBackground}
								onAdd={editor.addPoem}
								onMove={editor.movePoem}
								onRemove={askRemove}
								onGoTo={editor.goToStep}
								images={editor.images}
								onImageChange={editor.setPoemImage}
								onImageTransform={editor.setPoemImageTransform}
								onImageDescriptionChange={editor.setPoemImageDescription}
								onImageClear={editor.clearPoemImage}
								onAddBlock={editor.addPoemBlock}
								onApplyTemplate={editor.applyPoemTemplate}
								onBlockTextChange={editor.changePoemBlockText}
								onBlockRemove={editor.removePoemBlock}
								onBlockLayerChange={editor.movePoemBlockLayer}
								onBlockLockToggle={editor.togglePoemBlockLock}
								onAddShape={editor.addPoemShape}
								onRemoveShape={editor.removePoemShape}
								onShapeChange={editor.changePoemShape}
								onAddImageBlock={editor.addPoemImageBlock}
								onRemoveImageBlock={editor.removePoemImageBlock}
								onImageBlockChange={editor.changePoemImageBlock}
								onImageBlockLayerChange={editor.movePoemImageBlockLayer}
								onImageBlockLockToggle={editor.togglePoemImageBlockLock}
								onAddQrBlock={editor.addPoemQrBlock}
								onRemoveQrBlock={editor.removePoemQrBlock}
								onQrBlockChange={editor.changePoemQrBlock}
								onQrBlockLayerChange={editor.movePoemQrBlockLayer}
								onQrBlockLockToggle={editor.togglePoemQrBlockLock}
								onBlocksChange={editor.changePoemBlocks}
								onShapesChange={editor.changePoemShapes}
								onImageBlocksChange={editor.changePoemImageBlocks}
								onQrBlocksChange={editor.changePoemQrBlocks}
								biblioteca={biblioteca}
						/>
						) : null}

						{editor.step === "print" ? (
							<PrintStep
								format={editor.format}
								printMode={editor.printMode}
								printModeLocked={editor.printModeLocked}
								marks={editor.marks}
								safetyMargin={editor.safetyMargin}
								foldGuide={editor.foldGuide}
								pageNumbers={editor.pageNumbers}
								issues={editor.issues}
								diagrammable={editor.diagrammable}
								onFormatChange={editor.setFormat}
								onPrintModeChange={editor.setPrintMode}
								onMarksChange={editor.setMarks}
								onSafetyMarginChange={editor.setSafetyMargin}
								onFoldGuideChange={editor.setFoldGuide}
								onPageNumbersChange={editor.setPageNumbers}
								onDownload={editor.download}
								onGoTo={editor.goToStep}
							/>
						) : null}
					</div>
				)}

				<footer className="space-y-4">
					<div
						className="flex items-center justify-between gap-4"
						data-testid="navegacao-editor"
					>
						<button
							type="button"
							data-testid="botao-voltar-editor"
							onClick={editor.previousStep}
							disabled={first}
							className={`px-6 py-2 rounded-full font-semibold transition ${first
								? "bg-zinc-200 text-[var(--muted)] cursor-not-allowed dark:bg-zinc-800 dark:text-[var(--muted)]"
								: "bg-white dark:bg-zinc-900 border border-zinc-400 dark:border-zinc-600 hover:border-[var(--purple)] cursor-pointer"}`}
						>
							Voltar
						</button>

						<button
							type="button"
							data-testid="botao-continuar-editor"
							onClick={editor.nextStep}
							disabled={last || !editor.canOpen(STEPS[stepIndex(editor.step) + 1]?.id ?? "print")}
							className={`px-8 py-2 rounded-full font-semibold transition ${last ||
								!editor.canOpen(STEPS[stepIndex(editor.step) + 1]?.id ?? "print")
								? "bg-zinc-300 text-[var(--muted)] cursor-not-allowed dark:bg-zinc-800 dark:text-[var(--muted)]"
								: "bg-[var(--purple-dark)] text-white hover:opacity-90 cursor-pointer"}`}
						>
							Continuar
						</button>
					</div>

					<div className="text-center">
						<button
							type="button"
							onClick={askReset}
							className="text-sm text-[var(--muted)] underline hover:text-red-600 transition cursor-pointer"
						>
							Começar um novo zine
						</button>
					</div>
				</footer>

				{editor.step !== "review" && editor.step !== "print" ? (
					<section className="space-y-1">
						<h2 className="text-sm font-semibold">Resumo das pendências</h2>
						<IssueList
							issues={editor.issues}
							emptyMessage="Nenhuma pendência no zine."
						/>
					</section>
				) : null}
			</section>
		</main>
	);
}
