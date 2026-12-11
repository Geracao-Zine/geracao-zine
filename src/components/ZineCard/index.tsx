"use client";

import Link from "next/link";
import type { JSX } from "react";
import BotaoFavoritar from "@/components/BotaoFavoritar";
import Curtidas from "@/components/Curtidas";
import {
	DEFAULT_PAGE_BACKGROUND,
	authorClassOf,
	formatIsoDate,
	formatOption,
	pageBackgroundLuminance,
	titleClassOf,
} from "@/domain";
import { draftDoZine, type ZineDaConta } from "@/lib/zines/client";

type Props = {
	zine: ZineDaConta;
	/** Mostra o seletor de visibilidade; so o dono recebe. */
	onVisibilidade?: (zine: ZineDaConta, visibility: "private" | "public") => void;
	/** Mostra o botao de excluir; so o dono recebe. */
	onExcluir?: (zine: ZineDaConta) => void;
	onFavoritar?: (zine: ZineDaConta) => void;
	/** Desabilita as acoes enquanto uma requisicao daquele card esta em voo. */
	ocupado?: boolean;
};

const TINTA = pageBackgroundLuminance("#191817");

/** Escolhe o texto com maior contraste contra a capa, nao contra o tema da tela. */
function corDoTextoSobre(fundo: string): string {
	const luminancia = pageBackgroundLuminance(fundo);
	const contrasteComBranco = 1.05 / (luminancia + 0.05);
	const contrasteComTinta = (luminancia + 0.05) / (TINTA + 0.05);

	return contrasteComBranco >= contrasteComTinta ? "text-white" : "text-[#191817]";
}

function dataCurta(iso: string): string {
	if (!iso) {
		return "";
	}

	const data = new Date(iso);

	return Number.isNaN(data.getTime()) ? "" : data.toLocaleDateString("pt-BR");
}

/**
 * Um zine na listagem.
 *
 * As acoes mudam com o papel: quem escreveu edita, decide se divulga e pode
 * excluir; quem nao escreveu abre o zine e favorita. Editar o zine alheio
 * nunca aparece, porque a API tambem nao permite.
 *
 * Para quem so le, o card inteiro abre o zine: um botao "Visualizar" no rodape
 * obrigava a mirar num alvo pequeno quando a intencao ja era o card todo.
 */
export default function ZineCard({
	zine,
	onVisibilidade,
	onExcluir,
	onFavoritar,
	ocupado = false,
}: Props): JSX.Element {
	const nomeDoAutor = zine.author.name?.trim() || null;
	// O handle vence o nome como texto da tag: e o que o autor escolheu para ser
	// chamado, e o que da um endereco curto. Sem handle, cai para o nome.
	const handle = zine.author.username?.trim() || null;
	const autor = handle ?? nomeDoAutor ?? "Autor sem nome";
	// Handle vence o uuid como endereco. Quem nao escolheu handle continua tendo
	// perfil, entao o uuid segue valendo como link.
	const enderecoDoPerfil = handle
		? `/Perfil/@${handle}`
		: zine.author.id
			? `/Perfil/${zine.author.id}`
			: null;
	const publico = zine.visibility === "public";
	// O dono nao favorita o proprio zine, entao o canto da capa fica livre.
	const favoritavel = !zine.mine && Boolean(onFavoritar);
	// Quem nao escreveu abre o zine clicando em qualquer ponto do card. O dono
	// nao: ali convivem "Editar", o seletor e "Excluir", que nao podem dividir
	// area com um link que levaria para a leitura.
	const abrivel = !zine.mine;

	// A miniatura usa a capa real do rascunho salvo. Conteudo antigo que o
	// parser nao entende cai no titulo da linha, em vez de deixar o card vazio.
	const draft = draftDoZine(zine);
	const capa = draft?.cover ?? null;
	const dobra = draft ? formatOption(draft.format)?.label ?? "Dobra não definida" : "Dobra não definida";
	const fundo = draft?.background ?? DEFAULT_PAGE_BACKGROUND;
	const textoSobreFundo = corDoTextoSobre(fundo);
	const tituloDaCapa = capa?.title.trim() || zine.title;
	const dataDaCapa = capa ? formatIsoDate(capa.date) : "";
	const detalhes = [
		zine.mine ? "Seu zine" : "Zine da comunidade",
		dobra,
		dataCurta(zine.updatedAt),
	].filter(Boolean).join(" · ");

	return (
		<article
			className={`group relative flex flex-col rounded-2xl border border-zinc-300 bg-[var(--surface)] shadow-sm transition duration-300 motion-safe:hover:-translate-y-1 hover:shadow-xl dark:border-zinc-700 ${zine.mine ? "p-5" : "p-3"}`}
			data-testid="zine-card"
			data-zine-id={zine.id}
		>
			{abrivel ? (
				// Camada esticada em vez de um <a> em volta de tudo: o coracao mora dentro
				// do card, e link dentro de link nao e HTML valido nem navegavel pelo
				// teclado.
				<Link
					href={`/Library/${zine.id}`}
					aria-label={`Ver ${zine.title}`}
					className="absolute inset-0 rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--purple-dark)]"
					data-testid="card-abrir-zine"
				/>
			) : null}

			{/* `pointer-events-none` so quando ha link: a miniatura e `relative`,
			   entao ela pinta acima da camada esticada e engoliria o clique. */}
			<div
				className={`relative mb-3 overflow-hidden rounded-xl ${abrivel ? "pointer-events-none" : ""}`}
				data-testid="miniatura-capa"
			>
				<div
					className="relative flex aspect-[3/4] w-full flex-col justify-between overflow-hidden rounded-xl border border-zinc-300 p-4 text-center shadow-sm transition-transform duration-300 group-hover:scale-[1.01] dark:border-zinc-600"
					style={{ backgroundColor: fundo }}
				>
					<p className={`line-clamp-4 ${zine.mine ? "" : "pr-10"} text-base sm:text-lg font-bold leading-tight ${capa ? titleClassOf(capa) : ""} ${textoSobreFundo}`}>
						{tituloDaCapa}
					</p>

					<div className="space-y-0.5">
						{capa?.author ? (
							<p className={`line-clamp-1 text-[0.6rem] ${authorClassOf(capa)} ${textoSobreFundo}`}>
								{capa.author}
							</p>
						) : null}
						{dataDaCapa ? (
							<p className={`text-[0.55rem] ${textoSobreFundo} opacity-70`}>{dataDaCapa}</p>
						) : null}
					</div>
				</div>

				{favoritavel ? (
					// O chip de fundo mantem o contraste do coracao medido contra
					// `--surface`; direto sobre a capa ele poderia sumir.
					// `z-10` o poe acima da camada de clique, senao favoritar abriria
					// o zine. `pointer-events-auto` devolve o clique ao coracao dentro
					// da miniatura que passou a ignorar o ponteiro.
					<span className="pointer-events-auto absolute right-3 top-3 z-10 rounded-full bg-[var(--surface)]">
						<BotaoFavoritar
							favoritado={zine.favorited}
							disabled={ocupado}
							onToggle={() => onFavoritar?.(zine)}
						/>
					</span>
				) : null}
			</div>

			<div className="mb-2 flex flex-wrap items-center gap-2">
				{enderecoDoPerfil ? (
					// Link irmao da camada do card, nao filho: um <a> dentro do outro
					// nao e HTML valido. `relative z-10` o poe acima da camada, senao
					// clicar na tag abriria o zine em vez do perfil.
					<Link
						href={enderecoDoPerfil}
						className="relative z-10 inline-flex w-fit max-w-full items-center truncate rounded-full border border-zinc-300 bg-zinc-100/70 px-2.5 py-0.5 text-xs font-medium text-[var(--foreground)] transition hover:border-[var(--purple-dark)] hover:text-[var(--purple-dark)] dark:border-zinc-700 dark:bg-zinc-800/60"
						data-testid="tag-autor"
					>
						{handle || nomeDoAutor ? `@${autor}` : autor}
					</Link>
				) : (
					// Sem id do autor (API antiga) a tag continua sendo texto: link
					// para lugar nenhum e pior do que nenhum link.
					<span
						className="inline-flex w-fit max-w-full items-center truncate rounded-full border border-zinc-300 bg-zinc-100/70 px-2.5 py-0.5 text-xs font-medium text-[var(--foreground)] dark:border-zinc-700 dark:bg-zinc-800/60"
						data-testid="tag-autor"
					>
						{handle || nomeDoAutor ? `@${autor}` : autor}
					</span>
				)}
				{zine.category ? (
					<span
						className="inline-flex w-fit max-w-full items-center truncate rounded-full border border-[var(--accent)] px-2.5 py-0.5 text-xs font-medium text-[var(--accent)]"
						data-testid="tag-categoria"
					>
						{zine.category.name}
					</span>
				) : null}
			</div>
			{zine.mine ? (
				<p className="mb-2 text-xs text-[var(--muted)]" data-testid="detalhes-zine">
					{detalhes}
				</p>
			) : null}

			{/* Abaixo do zine, como no pedido: a contagem fica junto dos outros
			   metadados, sem competir com o coracao da capa. */}
			<div className={zine.mine ? "mb-4" : "mb-1"}>
				<Curtidas total={zine.likesCount} />
			</div>

			{zine.mine ? (
				<span
					className={
						publico
							? "mb-4 inline-flex w-fit items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700"
							: "mb-4 inline-flex w-fit items-center gap-1 rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-[var(--muted)]"
					}
					data-testid="selo-visibilidade"
				>
					{publico ? "Divulgado" : "Privado"}
				</span>
			) : null}

			{zine.mine ? (
				<div className="mt-auto flex flex-wrap items-center gap-2">
					<Link
						href={`/Editor?zine=${zine.id}`}
						className="rounded-md bg-[var(--purple-dark)] px-3 py-1.5 text-sm font-medium text-white"
					>
						Editar
					</Link>

					{onVisibilidade ? (
						<label className="flex items-center gap-2 text-sm text-[var(--foreground)]">
							<span className="sr-only">
								Visibilidade de {zine.title}
							</span>
							<select
								value={zine.visibility}
								disabled={ocupado}
								onChange={(evento) =>
									onVisibilidade(
										zine,
										evento.target.value === "public"
											? "public"
											: "private"
									)
								}
								className="rounded-md border border-zinc-400 dark:border-zinc-600 bg-[var(--surface)] px-2 py-1.5 text-sm disabled:opacity-50"
								data-testid="seletor-visibilidade"
							>
								<option value="private">Privado</option>
								<option value="public">Publico</option>
							</select>
						</label>
					) : null}

					{onExcluir ? (
						<button
							type="button"
							onClick={() => onExcluir(zine)}
							disabled={ocupado}
							aria-label={`Excluir ${zine.title}`}
							className="rounded-md border border-red-300 px-3 py-1.5 text-sm font-medium text-red-700 transition hover:bg-red-50 disabled:opacity-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950/40"
							data-testid="excluir-zine"
						>
							Excluir
						</button>
					) : null}
				</div>
			) : null}
		</article>
	);
}
