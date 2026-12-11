"use client";

import type { JSX } from "react";
import { SEM_CATEGORIA } from "@/lib/categorias/constantes";
import type { Categoria } from "@/lib/zines/client";
import {
	OPCOES_DE_DOBRA,
	TODAS_AS_CATEGORIAS,
	TODAS_AS_DOBRAS,
	type FiltroDeDobra,
} from "@/lib/zines/filtro-biblioteca";

type Props = {
	termo: string;
	dobra: FiltroDeDobra;
	categoria: string;
	categorias: Categoria[];
	total: number;
	onTermo: (termo: string) => void;
	onDobra: (dobra: FiltroDeDobra) => void;
	onCategoria: (categoria: string) => void;
	onLimpar: () => void;
};

function dobraDaOpcao(valor: string): FiltroDeDobra {
	return valor === TODAS_AS_DOBRAS ? TODAS_AS_DOBRAS : (valor as FiltroDeDobra);
}

export default function FiltrosDaBiblioteca({
	termo,
	dobra,
	categoria,
	categorias,
	total,
	onTermo,
	onDobra,
	onCategoria,
	onLimpar,
}: Props): JSX.Element {
	const filtrando =
		termo.trim().length > 0 ||
		dobra !== TODAS_AS_DOBRAS ||
		categoria !== TODAS_AS_CATEGORIAS;
	const opcoesDeCategoria = [
		{ valor: TODAS_AS_CATEGORIAS, rotulo: "Todas" },
		...categorias.map((item) => ({ valor: item.slug, rotulo: item.name })),
		{ valor: SEM_CATEGORIA, rotulo: "Sem categoria" },
	];

	return (
		<form
			role="search"
			onSubmit={(evento) => evento.preventDefault()}
			className="mb-8 rounded-2xl border border-zinc-300 bg-[var(--surface)] p-4 shadow-sm dark:border-zinc-700"
		>
			<div className="flex flex-col gap-3 sm:flex-row">
				<div className="min-w-0 flex-1">
					<label htmlFor="busca-biblioteca" className="sr-only">
						Buscar zines por título ou autor
					</label>
					<input
						id="busca-biblioteca"
						type="search"
						value={termo}
						onChange={(evento) => onTermo(evento.target.value)}
						placeholder="Buscar por título ou autor"
						className="w-full rounded-lg border border-zinc-400 bg-[var(--background)] px-4 py-2.5 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--purple-dark)] dark:border-zinc-600"
					/>
				</div>

				<div className="sm:w-52">
					<label htmlFor="filtro-dobra" className="sr-only">
						Filtrar por dobra
					</label>
					<select
						id="filtro-dobra"
						value={dobra}
						onChange={(evento) => onDobra(dobraDaOpcao(evento.target.value))}
						className="w-full rounded-lg border border-zinc-400 bg-[var(--background)] px-3 py-2.5 text-sm text-[var(--foreground)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--purple-dark)] dark:border-zinc-600"
					>
						<option value={TODAS_AS_DOBRAS}>Todas as dobras</option>
						{OPCOES_DE_DOBRA.map((opcao) => (
							<option key={opcao.id} value={opcao.id}>
								{opcao.label}
							</option>
						))}
					</select>
				</div>
			</div>

			<div className="mt-4">
				<div
					id="filtro-categoria"
					role="group"
					aria-label="Filtrar por categoria"
					data-testid="filtro-categoria"
					className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
				>
					{opcoesDeCategoria.map((opcao) => {
						const ativa = categoria === opcao.valor;

						return (
							<button
								key={opcao.valor}
								type="button"
								aria-pressed={ativa}
								onClick={() => onCategoria(opcao.valor)}
								className={`shrink-0 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
									ativa
										? "border-[var(--orange)] bg-[var(--orange)] text-[var(--on-orange)]"
										: "border-transparent bg-[var(--foreground)] text-[var(--background)] hover:bg-[var(--purple-dark)] dark:border-white/10 dark:bg-white/10 dark:text-[var(--foreground)] dark:hover:bg-white/15"
								}`}
							>
								{opcao.rotulo}
							</button>
						);
					})}
				</div>
			</div>

			<div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted)]">
				<p role="status" aria-live="polite">
					{total === 1 ? "1 zine encontrado" : `${total} zines encontrados`}
				</p>
				{filtrando ? (
					<button
						type="button"
						onClick={onLimpar}
						className="font-semibold text-[var(--accent)] underline-offset-2 hover:underline"
					>
						Limpar filtros
					</button>
				) : null}
			</div>
		</form>
	);
}
