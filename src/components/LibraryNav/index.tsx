"use client";

import type { JSX } from "react";
import type { IconType } from "react-icons";
import { HiOutlineBookOpen, HiOutlineHeart, HiOutlineSquare2Stack } from "react-icons/hi2";

export type Aba = "biblioteca" | "meus" | "favoritos";

type Item = {
	aba: Aba;
	rotulo: string;
	icone: IconType;
};

const ITENS: Item[] = [
	{ aba: "biblioteca", rotulo: "Biblioteca", icone: HiOutlineBookOpen },
	{ aba: "meus", rotulo: "Meus", icone: HiOutlineSquare2Stack },
	{ aba: "favoritos", rotulo: "Favoritos", icone: HiOutlineHeart },
];

type Props = {
	aba: Aba;
	onSelect: (aba: Aba) => void;
};

/**
 * Secoes da biblioteca.
 *
 * No celular este bloco nao vira barra propria: ele entra no meio da
 * BarraInferior, que e a unica barra fixa da tela. No desktop nao existe barra
 * inferior, entao ele se desenha como uma pilula acima da lista.
 */
export default function LibraryNav({ aba, onSelect }: Props): JSX.Element {
	return (
		<nav
			aria-label="Secoes da biblioteca"
			className="w-full md:mx-auto md:mb-8 md:w-fit md:rounded-full md:border md:border-zinc-400 md:dark:border-zinc-600"
		>
			<div role="tablist" className="grid h-full grid-cols-3 md:flex md:gap-1 md:p-1">
				{ITENS.map((item) => {
					const ativa = item.aba === aba;
					const Icone = item.icone;

					return (
						<button
							key={item.aba}
							type="button"
							role="tab"
							aria-selected={ativa}
							onClick={() => onSelect(item.aba)}
							className={`
								flex min-w-0 flex-col items-center justify-center gap-1 px-1 py-2 transition
								md:flex-row md:gap-2 md:rounded-full md:px-4 md:py-1.5
								${ativa
									? "text-[var(--accent)] md:bg-[var(--accent-solid)] md:text-white"
									: "text-[var(--muted)] md:hover:text-[var(--accent)]"}
							`}
						>
							<Icone aria-hidden className="h-6 w-6 shrink-0 md:h-5 md:w-5" />
							<span
								className={`
									max-w-full truncate text-[0.7rem] md:text-sm
									${ativa ? "font-semibold" : "font-medium"}
								`}
							>
								{item.rotulo}
							</span>
						</button>
					);
				})}
			</div>
		</nav>
	);
}
