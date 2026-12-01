"use client";

import type { JSX } from "react";
import { OPCOES_DE_DOBRA, TODAS_AS_DOBRAS, type FiltroDeDobra } from "@/lib/zines/filtro-biblioteca";

type Props = {
	termo: string;
	dobra: FiltroDeDobra;
	total: number;
	onTermo: (termo: string) => void;
	onDobra: (dobra: FiltroDeDobra) => void;
	onLimpar: () => void;
};

function dobraDaOpcao(valor: string): FiltroDeDobra {
	return valor === TODAS_AS_DOBRAS ? TODAS_AS_DOBRAS : (valor as FiltroDeDobra);
}

export default function FiltrosDaBiblioteca({
	termo,
	dobra,
	total,
	onTermo,
	onDobra,
	onLimpar,
}: Props): JSX.Element {
	const filtrando = termo.trim().length > 0 || dobra !== TODAS_AS_DOBRAS;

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

				<div className="sm:w-64">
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
