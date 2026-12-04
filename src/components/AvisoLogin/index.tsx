"use client";

import { useCallback, useEffect, useRef, type JSX, type KeyboardEvent } from "react";
import { GrClose } from "react-icons/gr";
import BotaoEntrar from "@/components/BotaoEntrar";

type Props = {
	/** Fecha o modal. Chamado pelo X, pelo Esc e pelo clique fora do cartao. */
	onFechar: () => void;
	/** Texto da acao que pediu login; o padrao continua sendo favoritar. */
	descricao?: string;
};

/**
 * Aviso de que a acao exige conta, com o botao de entrar.
 *
 * Reaproveita `BotaoEntrar` em vez de repetir o fluxo do Google: ele ja cuida do
 * carregamento do script, do prazo e das mensagens de falha. Ao entrar, o
 * `onNavegar` dele fecha o modal.
 *
 * O foco vai para o cartao ao abrir e volta para o gatilho ao fechar, senao o
 * teclado ficaria perdido no fim do documento depois do Esc.
 */
export default function AvisoLogin({ onFechar, descricao }: Props): JSX.Element {
	const cartao = useRef<HTMLDivElement>(null);
	const anterior = useRef<HTMLElement | null>(null);

	useEffect(() => {
		anterior.current = document.activeElement as HTMLElement | null;
		cartao.current?.focus();

		return () => {
			anterior.current?.focus();
		};
	}, []);

	const aoTeclar = useCallback(
		(evento: KeyboardEvent<HTMLDivElement>): void => {
			if (evento.key === "Escape") {
				evento.stopPropagation();
				onFechar();
				return;
			}

			// Prende o Tab no cartao: sem isso o foco sairia para a pagina atras do
			// modal, que continua no DOM e visualmente coberta.
			if (evento.key !== "Tab" || !cartao.current) {
				return;
			}

			const focaveis = cartao.current.querySelectorAll<HTMLElement>(
				'button:not([disabled]), a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
			);

			if (focaveis.length === 0) {
				return;
			}

			const primeiro = focaveis[0];
			const ultimo = focaveis[focaveis.length - 1];

			if (evento.shiftKey && document.activeElement === primeiro) {
				evento.preventDefault();
				ultimo.focus();
			} else if (!evento.shiftKey && document.activeElement === ultimo) {
				evento.preventDefault();
				primeiro.focus();
			}
		},
		[onFechar]
	);

	return (
		<div
			className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 px-4 py-8"
			onClick={onFechar}
			onKeyDown={aoTeclar}
		>
			<div
				ref={cartao}
				role="dialog"
				aria-modal="true"
				aria-labelledby="aviso-login-titulo"
				aria-describedby="aviso-login-descricao"
				tabIndex={-1}
				onClick={(evento) => evento.stopPropagation()}
				className="w-full max-w-sm rounded-2xl border border-zinc-300 bg-[var(--surface)] p-6 text-[var(--foreground)] shadow-xl outline-none dark:border-zinc-700"
				data-testid="aviso-login"
			>
				<div className="mb-4 flex items-start justify-between gap-3">
					<h2 id="aviso-login-titulo" className="text-lg font-bold">
						Você não está logado
					</h2>
					<button
						type="button"
						onClick={onFechar}
						aria-label="Fechar aviso"
						className="rounded-full p-1 text-[var(--muted)] transition hover:text-[var(--foreground)]"
					>
						<GrClose aria-hidden size={20} />
					</button>
				</div>

				<p id="aviso-login-descricao" className="mb-5 text-sm text-[var(--muted)]">
					{descricao ??
						"Entre com sua conta Google para favoritar este zine. Seus favoritos ficam salvos na sua conta e aparecem em qualquer navegador."}
				</p>

				<BotaoEntrar onNavegar={onFechar} />
			</div>
		</div>
	);
}
