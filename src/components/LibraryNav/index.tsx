"use client";

import Link from "next/link";
import type { JSX } from "react";
import type { IconType } from "react-icons";
import { HiOutlineBookOpen, HiOutlineHeart, HiOutlineSquare2Stack } from "react-icons/hi2";

export type Aba = "biblioteca" | "meus" | "favoritos";

const ABAS: readonly Aba[] = ["biblioteca", "meus", "favoritos"];

/** Valida o `?aba=` que vem da home: query string e texto livre, nao um tipo. */
export function isAba(valor: string | null): valor is Aba {
	return valor !== null && (ABAS as readonly string[]).includes(valor);
}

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

/** Listas que so existem para quem tem conta: visitante nao tem o que abrir. */
const DA_CONTA: readonly Aba[] = ["meus", "favoritos"];

/** `true` para as abas que dependem de sessao ("Meus" e "Favoritos"). */
export function ehDaConta(aba: Aba): boolean {
	return DA_CONTA.includes(aba);
}

type Props = {
	/** `null` quando nenhuma aba esta ativa: na home o menu so leva a biblioteca. */
	aba: Aba | null;
	onSelect: (aba: Aba) => void;
	/**
	 * Quando informado, cada item vira um link para a pagina da aba em vez de
	 * uma aba local. Na home o menu navega; na biblioteca ele troca de lista.
	 */
	href?: (aba: Aba) => string;
	/**
	 * `null` enquanto a sessao carrega. Sem saber quem entrou nao da para decidir
	 * se "Meus" e "Favoritos" existem; chutar mostraria listas que o visitante
	 * nao tem, e ele so descobriria isso ao clicar.
	 */
	autenticado: boolean | null;
};

/**
 * Secoes da biblioteca.
 *
 * No celular este bloco nao vira barra propria: ele entra no meio da
 * BarraInferior, que e a unica barra fixa da tela. No desktop nao existe barra
 * inferior, entao ele se desenha como uma pilula acima da lista.
 */
export default function LibraryNav({ aba, onSelect, href, autenticado }: Props): JSX.Element {
	const comoLinks = href !== undefined;
	const itens = autenticado === true ? ITENS : ITENS.filter((item) => !ehDaConta(item.aba));

	return (
		<nav
			aria-label={comoLinks ? "Atalhos da conta" : "Secoes da biblioteca"}
			className="w-full md:mx-auto md:mb-8 md:w-fit md:rounded-full md:border md:border-zinc-400 md:dark:border-zinc-600"
		>
			<div
				role={comoLinks ? undefined : "tablist"}
				className={`grid h-full md:flex md:gap-1 md:p-1 ${
					itens.length === 3 ? "grid-cols-3" : "grid-cols-1"
				}`}
			>
				{itens.map((item) => {
					const ativa = item.aba === aba;
					const Icone = item.icone;
					const classes = `
						flex min-w-0 flex-col items-center justify-center gap-1 px-1 py-2 transition
						md:flex-row md:gap-2 md:rounded-full md:px-4 md:py-1.5
						${ativa
							? "text-[var(--accent)] md:bg-[var(--accent-solid)] md:text-white"
							: "text-[var(--muted)] md:hover:text-[var(--accent)]"}`;
					const conteudo = (
						<>
							<Icone aria-hidden className="h-6 w-6 shrink-0 md:h-5 md:w-5" />
							<span
								className={`
									max-w-full truncate text-[0.7rem] md:text-sm
									${ativa ? "font-semibold" : "font-medium"}`}
							>
									{item.rotulo}
							</span>
						</>
					);

					// Aqui nao ha aba local para marcar: cada item e uma pagina, e a
					// aba ativa e assunto da biblioteca, nao da home.
					if (comoLinks) {
						return (
							<Link key={item.aba} href={href(item.aba)} className={classes}>
								{conteudo}
							</Link>
						);
					}

					return (
						<button
							key={item.aba}
							type="button"
							role="tab"
							aria-selected={ativa}
							onClick={() => onSelect(item.aba)}
							className={classes}
						>
								{conteudo}
						</button>
					);
				})}
			</div>
		</nav>
	);
}
