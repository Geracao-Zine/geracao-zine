"use client";

import type { JSX } from "react";
import { HiHeart, HiOutlineHeart } from "react-icons/hi2";
import Dica from "@/components/Dica";

type Props = {
	favoritado: boolean;
	onToggle: () => void;
	disabled?: boolean;
};

/**
 * Coracao de favoritar.
 *
 * Vazio quando nao esta favoritado, cheio quando esta: a forma carrega o estado,
 * nao so a cor, para nao depender de percepcao de cor. O rotulo acessivel diz a
 * acao ("Favoritar"/"Desfavoritar") e `aria-pressed` anuncia o estado atual.
 *
 * A cor de favoritado e `--accent-warm` e nao `--orange`: o laranja de marca da
 * 2.65:1 sobre o fundo claro, abaixo do 3:1 que um icone precisa.
 */
export default function BotaoFavoritar({ favoritado, onToggle, disabled = false }: Props): JSX.Element {
	const Icone = favoritado ? HiHeart : HiOutlineHeart;
	const rotulo = favoritado ? "Desfavoritar" : "Favoritar";

	return (
		<Dica rotulo={rotulo}>
			{/* Botao desabilitado nao recebe ponteiro: o span segura a dica. */}
			<span className={disabled ? "inline-flex cursor-not-allowed" : "inline-flex"}>
				<button
					type="button"
					disabled={disabled}
					aria-pressed={favoritado}
					aria-label={rotulo}
					onClick={onToggle}
					className={`
						inline-flex h-9 w-9 items-center justify-center rounded-full border transition
						disabled:opacity-50
						${favoritado
							? "border-[var(--accent-warm)] text-[var(--accent-warm)]"
							: "border-zinc-400 text-[var(--muted)] hover:border-[var(--accent-warm)] hover:text-[var(--accent-warm)] dark:border-zinc-600"}`}
					data-testid="botao-favoritar"
				>
					<Icone aria-hidden className="h-5 w-5" />
				</button>
			</span>
		</Dica>
	);
}
