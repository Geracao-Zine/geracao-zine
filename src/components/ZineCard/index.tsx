"use client";

import Link from "next/link";
import { useState, type JSX } from "react";
import { HiOutlineEye, HiOutlineEyeSlash, HiOutlinePencil, HiOutlineTrash } from "react-icons/hi2";
import BotaoCompartilhar from "@/components/BotaoCompartilhar";
import BotaoFavoritar from "@/components/BotaoFavoritar";
import Curtidas from "@/components/Curtidas";
import {
	COVER_PAGE_ID,
	DEFAULT_PAGE_BACKGROUND,
	authorClassOf,
	formatIsoDate,
	formatOption,
	pageBackgroundLuminance,
	titleClassOf,
} from "@/domain";
import { useImageUrl } from "@/hooks/useImageUrl";
import { draftDoZine, type ZineDaConta } from "@/lib/zines/client";

type Props = {
	zine: ZineDaConta;
	/** Mostra o botao de visibilidade; so o dono recebe. */
	onVisibilidade?: (zine: ZineDaConta, visibility: "private" | "public") => Promise<boolean> | void;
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
	// Compartilhar um zine privado so faz sentido depois de publicar: o link
	// privado responde 404 para quem recebe.
	const publicarParaCompartilhar =
		zine.mine && !publico && onVisibilidade
			? async (): Promise<boolean> => (await onVisibilidade(zine, "public")) === true
			: undefined;
	// O dono nao favorita o proprio zine; no lugar do botao fica so a contagem.
	const favoritavel = !zine.mine && Boolean(onFavoritar);
	// Quem nao escreveu abre o zine clicando em qualquer ponto do card. O dono
	// nao: ali convivem editar, visibilidade e excluir, que nao podem dividir
	// area com um link que levaria para a leitura.
	const abrivel = !zine.mine;

	// A miniatura usa a capa real do rascunho salvo. Conteudo antigo que o
	// parser nao entende cai no titulo da linha, em vez de deixar o card vazio.
	const draft = draftDoZine(zine);
	const capa = draft?.cover ?? null;
	const imagemDaCapa = draft?.images[COVER_PAGE_ID] ?? null;
	const urlDaCapa = useImageUrl(imagemDaCapa?.assetId ?? null, zine.id);
	const [imagemFalhou, setImagemFalhou] = useState(false);
	const mostrarImagem = Boolean(urlDaCapa) && !imagemFalhou;
	const dobra = draft ? formatOption(draft.format)?.label ?? "Dobra não definida" : "Dobra não definida";
	const fundo = draft?.background ?? DEFAULT_PAGE_BACKGROUND;
	const textoSobreFundo = mostrarImagem ? "text-[#191817]" : corDoTextoSobre(fundo);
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
					className="relative flex aspect-[3/4] w-full overflow-hidden rounded-xl border border-zinc-300 p-4 text-center shadow-sm transition-transform duration-300 group-hover:scale-[1.01] dark:border-zinc-600"
					style={{ backgroundColor: fundo }}
				>
					{mostrarImagem ? (
						<>
							{/* Imagem servida pelo endpoint privado, sem dominio publico para liberar. */}
							{/* eslint-disable-next-line @next/next/no-img-element */}
							<img
								src={urlDaCapa ?? undefined}
								alt={imagemDaCapa?.alt?.trim() || ""}
								loading="lazy"
								decoding="async"
								onError={() => setImagemFalhou(true)}
								className="absolute inset-0 h-full w-full object-cover"
							/>
							<div aria-hidden="true" className="absolute inset-0 bg-white/70" />
						</>
					) : null}

					<div className="relative flex h-full w-full flex-col justify-between">
						<p className={`line-clamp-4 text-base sm:text-lg font-bold leading-tight ${capa ? titleClassOf(capa) : ""} ${textoSobreFundo}`}>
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
				</div>

				{zine.mine ? (
					<Link
						href={`/Library/${zine.id}`}
						aria-label={`Visualizar ${zine.title}`}
						title={`Visualizar ${zine.title}`}
						className="absolute inset-0 z-10 rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--purple-dark)]"
						data-testid="capa-abrir-zine"
					/>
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

			<div className="relative z-10 flex flex-wrap items-center mt-auto gap-2">
				{favoritavel ? (
					<BotaoFavoritar
						favoritado={zine.favorited}
						disabled={ocupado}
						total={zine.likesCount}
						onToggle={() => onFavoritar?.(zine)}
					/>
				) : (
					<Curtidas total={zine.likesCount} compacto />
				)}
				<BotaoCompartilhar
					zineId={zine.id}
					titulo={zine.title}
					autor={zine.author.name}
					publico={publico}
					onPublicar={publicarParaCompartilhar}
				/>

				{zine.mine ? (
					<div className="flex shrink-0 items-center gap-1">
						<Link
							href={`/Editor?zine=${zine.id}`}
							title={`Editar ${zine.title}`}
							aria-label={`Editar ${zine.title}`}
							className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[var(--purple-dark)] text-white transition hover:opacity-90"
							data-testid="editar-zine"
						>
							<HiOutlinePencil aria-hidden className="h-4 w-4" />
						</Link>

						{onVisibilidade ? (
							<button
								type="button"
								onClick={() => onVisibilidade(zine, publico ? "private" : "public")}
								disabled={ocupado}
								title={publico ? "Privatizar" : "Publicar"}
								aria-label={publico ? `Privatizar ${zine.title}` : `Publicar ${zine.title}`}
								className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-zinc-400 text-[var(--foreground)] transition hover:border-[var(--purple)] disabled:opacity-50 dark:border-zinc-600"
								data-testid="alternar-visibilidade"
							>
								{publico ? (
									<HiOutlineEyeSlash aria-hidden className="h-4 w-4" />
								) : (
									<HiOutlineEye aria-hidden className="h-4 w-4" />
								)}
							</button>
						) : null}

						{onExcluir ? (
							<button
								type="button"
								onClick={() => onExcluir(zine)}
								disabled={ocupado}
								title={`Excluir ${zine.title}`}
								aria-label={`Excluir ${zine.title}`}
								className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-red-300 text-red-700 transition hover:bg-red-50 disabled:opacity-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950/40"
								data-testid="excluir-zine"
							>
								<HiOutlineTrash aria-hidden className="h-4 w-4" />
							</button>
						) : null}
					</div>
				) : null}
			</div>
		</article>
	);
}
