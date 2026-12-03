import type { JSX } from "react";
import type { Migracao } from "@/hooks/useMigrarRascunho";

type Props = {
	migracao: Migracao;
};

/**
 * Oferta de levar para a conta o rascunho escrito antes de entrar.
 *
 * O texto ja foi para a conta sozinho; a oferta existe para a pessoa saber disso
 * e decidir o que fazer com a copia do navegador. Recusar mantem a copia, entao
 * os dois caminhos sao seguros.
 */
export default function AvisoMigracao({ migracao }: Props): JSX.Element | null {
	if (!migracao.oferta) {
		return null;
	}

	return (
		<div
			role="status"
			className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100"
		>
			<p>
				O rascunho que você escreveu neste navegador já foi para a sua conta. Quer
				apagar a cópia que ficou aqui?
			</p>

			<div className="mt-2 flex flex-wrap gap-2">
				<button
					type="button"
					onClick={migracao.aceitar}
					className="rounded-full bg-[var(--purple-dark)] px-4 py-1 font-semibold text-white hover:opacity-90 cursor-pointer"
				>
					Apagar cópia do navegador
				</button>

				<button
					type="button"
					onClick={migracao.recusar}
					className="rounded-full border border-amber-400 px-4 py-1 font-semibold hover:border-amber-600 cursor-pointer dark:border-amber-600"
				>
					Manter aqui também
				</button>
			</div>
		</div>
	);
}
