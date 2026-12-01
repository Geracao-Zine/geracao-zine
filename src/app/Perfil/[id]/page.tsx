"use client";

import { useParams } from "next/navigation";
import type { JSX } from "react";
import { useEffect, useState } from "react";
import BotaoVoltar from "@/components/BotaoVoltar";
import ZineCard from "@/components/ZineCard";
import { obterPerfil, type PerfilDoAutor } from "@/lib/zines/client";

type Estado =
	| { fase: "carregando" }
	| { fase: "erro"; motivo: string }
	| { fase: "pronto"; perfil: PerfilDoAutor; eu: boolean };

/**
 * Perfil publico de quem publica zines.
 *
 * A tela e a mesma para todo mundo: uma vitrine dos zines publicos do autor.
 * O `eu` que a API calcula pela sessao so muda o texto de perfil vazio — a
 * acao de editar perfil ainda nao existe, e o plano dela esta no ROADMAP.
 *
 * Nada aqui decide permissao: a lista ja vem filtrada por `visibility`
 * publica no servidor, entao zine privado nao chega a esta tela.
 */
export default function PerfilPage(): JSX.Element {
	const { id } = useParams<{ id: string }>();
	const [estado, setEstado] = useState<Estado>({ fase: "carregando" });

	useEffect(() => {
		let vivo = true;

		void obterPerfil(id).then((resultado) => {
			if (!vivo) {
				return;
			}

			setEstado(
				resultado.ok
					? { fase: "pronto", perfil: resultado.perfil, eu: resultado.eu }
					: { fase: "erro", motivo: resultado.motivo }
			);
		});

		return () => {
			vivo = false;
		};
	}, [id]);

	if (estado.fase === "carregando") {
		return (
			<main className="min-h-[var(--altura-conteudo)] px-6 py-20">
				<p className="text-center text-[var(--muted)]">Carregando…</p>
			</main>
		);
	}

	if (estado.fase === "erro") {
		return (
			<main className="min-h-[var(--altura-conteudo)] px-6 py-20">
				<div className="mx-auto max-w-xl text-center">
					<p role="alert" className="mb-6 text-[var(--foreground)]">{estado.motivo}</p>
					<div className="flex justify-center">
						<BotaoVoltar destino="/Library" rotulo="Voltar para a biblioteca" />
					</div>
				</div>
			</main>
		);
	}

	const { perfil, eu } = estado;
	const nome = perfil.name?.trim() || "Autor sem nome";
	const inicial = nome.slice(0, 1).toUpperCase();

	return (
		<main className="min-h-[var(--altura-conteudo)] bg-[var(--background)] px-6 py-16 text-[var(--foreground)]">
			<div className="mx-auto max-w-4xl">
				<div className="mb-10 flex flex-wrap items-center gap-4">
					<BotaoVoltar destino="/Library" rotulo="Voltar para a biblioteca" />

					{perfil.avatarUrl ? (
						// Avatar de terceiro vem por URL: `next/image` exigiria liberar cada
						// dominio no `next.config`, e aqui a imagem e pequena e decorativa.
						// eslint-disable-next-line @next/next/no-img-element
						<img
							src={perfil.avatarUrl}
							alt=""
							className="h-16 w-16 rounded-full border border-zinc-300 object-cover dark:border-zinc-700"
							data-testid="avatar-do-autor"
						/>
					) : (
						// Sem foto, a inicial do nome: um circulo vazio nao diz de quem e o perfil.
						<span
							aria-hidden="true"
							className="flex h-16 w-16 items-center justify-center rounded-full border border-zinc-300 bg-zinc-100 text-xl font-semibold text-[var(--muted)] dark:border-zinc-700 dark:bg-zinc-800"
							data-testid="avatar-do-autor"
						>
							{inicial}
						</span>
					)}

					<div className="min-w-0">
						<h1 className="text-3xl font-bold" data-testid="nome-do-autor">{nome}</h1>
						<p className="text-sm text-[var(--muted)]" data-testid="total-de-zines">
							{perfil.zines.length === 1 ? "1 zine publico" : `${perfil.zines.length} zines publicos`}
						</p>
					</div>
				</div>

				{perfil.zines.length === 0 ? (
					<p className="rounded-xl border border-dashed border-zinc-300 px-6 py-12 text-center text-[var(--muted)] dark:border-zinc-700">
						{eu
							? "Voce ainda nao divulgou nenhum zine. Publique um para ele aparecer aqui."
							: "Este autor ainda nao divulgou nenhum zine."}
					</p>
				) : (
					<div className="grid gap-8 sm:grid-cols-2 md:grid-cols-3">
						{perfil.zines.map((zine) => (
							<ZineCard key={zine.id} zine={zine} />
						))}
					</div>
				)}
			</div>
		</main>
	);
}
