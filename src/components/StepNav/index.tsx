import type { JSX } from "react";
import type { StepStatus, ZineStep } from "@/domain";
import { STEPS } from "@/domain";
import Dica from "@/components/Dica";

type Props = {
	current: ZineStep;
	statusOf: (step: ZineStep) => StepStatus;
	canOpen: (step: ZineStep) => boolean;
	onSelect: (step: ZineStep) => void;
};

const BADGE: Record<StepStatus, string> = {
	done: "✓",
	pending: "!",
	blocked: "·",
};

const BADGE_CLASS: Record<StepStatus, string> = {
	done: "bg-green-700 text-white",
	pending: "bg-amber-500 text-[var(--on-orange)]",
	blocked: "bg-zinc-300 text-[var(--muted)] dark:bg-zinc-700 dark:text-[var(--foreground)]",
};

export default function StepNav({
	current,
	statusOf,
	canOpen,
	onSelect,
}: Props): JSX.Element {
	return (
		<nav aria-label="Etapas do cadastro">
			<ol className="flex flex-wrap gap-2">
				{STEPS.map((step, index) => {
					const active = step.id === current;
					const open = canOpen(step.id);
					const status = statusOf(step.id);

					return (
						<li key={step.id} className="flex-1 min-w-[8rem]">
							{/* Etapa bloqueada tambem precisa explicar o motivo, e botao
							    desabilitado nao recebe ponteiro: a dica fica no span. */}
							<Dica
								rotulo={
									open
										? step.description
										: "Conclua o conteúdo mínimo para liberar"
								}
							>
								<span className="block">
									<button
										type="button"
										onClick={() => onSelect(step.id)}
										disabled={!open}
										aria-current={active ? "step" : undefined}
										className={`
											w-full text-left rounded-xl border-2 px-3 py-1.5 transition
											${active
												? "border-[var(--purple-dark)] bg-white dark:bg-zinc-900"
												: "border-transparent bg-white/60 dark:bg-zinc-900/60"}
											${open
												? "cursor-pointer hover:border-[var(--purple)]"
												: "opacity-50 cursor-not-allowed"}
										`}
									>
										<span className="flex items-center justify-between gap-2">
											<span className="text-xs uppercase tracking-wide text-[var(--muted)]">
												Etapa {index + 1}
											</span>
											<span
												aria-label={`Situação: ${status}`}
												className={`h-4 w-4 rounded-full text-[10px] flex items-center justify-center shrink-0 ${BADGE_CLASS[status]}`}
											>
												{BADGE[status]}
											</span>
										</span>
										<span className="block font-semibold text-sm mt-0.5 truncate">
											{step.label}
										</span>
									</button>
								</span>
							</Dica>
						</li>
					);
				})}
			</ol>
		</nav>
	);
}
