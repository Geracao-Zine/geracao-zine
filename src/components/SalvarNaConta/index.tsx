"use client";

import type { JSX } from "react";
import { HiCheckCircle } from "react-icons/hi2";
import type { SalvarNaConta } from "@/hooks/useSalvarNaConta";

const ROTULOS: Record<SalvarNaConta["estado"], string> = {
	inativo: "Salvo apenas neste navegador",
	pendente: "Alterações não salvas",
	salvando: "Salvando…",
	salvo: "Salvo na conta",
	erro: "Não foi possível salvar",
};

type Props = {
	conta: SalvarNaConta;
	/** Falso para anonimo: a barra da conta so aparece para quem entrou. */
	autenticado: boolean;
};

/**
 * Botao explicito e indicador de estado do salvamento na conta.
 *
 * Para quem nao esta logado o componente explica onde o rascunho esta, sem
 * oferecer um botao que nao pode funcionar. O rascunho local vale nos dois casos.
 */
export default function SalvarNaContaBotao({ conta, autenticado }: Props): JSX.Element {
	if (!autenticado) {
		return (
			<p className="text-sm text-[var(--muted)]" data-testid="conta-anonimo">
				Seu rascunho fica salvo neste navegador. Entre na conta para abrir em outro
				dispositivo.
			</p>
		);
	}

	const salvando = conta.estado === "salvando";
	const publico = conta.visibility === "public";

	const alternarVisibilidade = (): void => {
		if (
			!publico &&
			!window.confirm(
				"Divulgar este zine na biblioteca publica? Qualquer pessoa com o link vai poder ler."
			)
		) {
			return;
		}

		void conta.definirVisibilidade(publico ? "private" : "public");
	};

	return (
		<div className="space-y-2" data-testid="conta-barra">
			<div className="flex flex-wrap items-center justify-between gap-3">
				{/* Antes do primeiro salvamento nao existe zine para divulgar, entao o
				    interruptor so aparece depois que a conta tem o texto. */}
				{conta.visibility === null ? null : (
					<label className="flex items-center gap-2 text-sm text-[var(--foreground)]">
						<input
							type="checkbox"
							checked={publico}
							onChange={alternarVisibilidade}
							disabled={salvando}
							className="h-4 w-4 accent-[var(--purple-dark)]"
							data-testid="interruptor-visibilidade"
						/>
						{publico ? "Divulgado" : "Privado"}
					</label>
				)}

				<button
					type="button"
					onClick={() => {
						void conta.salvarAgora();
					}}
					disabled={salvando || !conta.podeSalvar}
					title={
						conta.podeSalvar
							? "Salvar este zine na sua conta"
							: "Dê um título ao zine para salvar na conta"
					}
					className="ml-auto flex items-center gap-2 rounded-md bg-[var(--purple-dark)] px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
				>
					<HiCheckCircle aria-hidden className="h-4 w-4 shrink-0" />
					Salvar na conta
				</button>
			</div>

			<div className="flex flex-wrap items-center justify-center gap-2">
				<span
					role="status"
					aria-live="polite"
					data-estado={conta.estado}
					className={
						conta.estado === "erro"
							? "text-sm text-red-600 dark:text-red-400"
							: "text-sm text-[var(--muted)]"
					}
				>
					{ROTULOS[conta.estado]}
				</span>

				{conta.erro ? (
					<span className="text-sm text-red-600 dark:text-red-400">{conta.erro}</span>
				) : null}
			</div>
		</div>
	);
}
