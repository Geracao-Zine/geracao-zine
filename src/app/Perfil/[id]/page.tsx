"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import type { JSX } from "react";
import { useEffect, useState } from "react";
import { HiOutlinePencil } from "react-icons/hi2";
import AvisoLogin from "@/components/AvisoLogin";
import BotaoSeguir from "@/components/BotaoSeguir";
import BotaoVoltar from "@/components/BotaoVoltar";
import ListaDeConexoes from "@/components/ListaDeConexoes";
import ZineCard from "@/components/ZineCard";
import { useSession } from "@/hooks/useSession";
import { alternarSeguir, obterPerfil, type PerfilDoAutor, type TipoConexao } from "@/lib/zines/client";

type Estado =
	| { fase: "carregando" }
	| { fase: "erro"; motivo: string }
	| { fase: "pronto"; perfil: PerfilDoAutor; eu: boolean };

/**
 * Perfil publico de quem publica zines.
 *
 * A tela e a mesma para todo mundo: uma vitrine do que o autor publicou. O
 * `eu` que a API calcula pela sessao muda duas coisas — o botao de editar e o
 * fato de o dono ver tambem os proprios rascunhos.
 *
 * Nada aqui decide permissao: quem filtra `visibility` e o servidor, e a lista
 * de rascunhos so vem quando o pedido traz a sessao do dono.
 */
export default function PerfilPage(): JSX.Element {
	const { id } = useParams<{ id: string }>();
	const { sessao } = useSession();
	const [estado, setEstado] = useState<Estado>({ fase: "carregando" });
	const [pedindoLogin, setPedindoLogin] = useState(false);
	const [listaAberta, setListaAberta] = useState<TipoConexao | null>(null);
	const [ajusteSeguir, setAjusteSeguir] = useState<{
		autorId: string;
		following: boolean;
		followersCount: number;
		followingCount: number;
	} | null>(null);
	const [salvandoSeguir, setSalvandoSeguir] = useState(false);
	const [erroSeguir, setErroSeguir] = useState<string | null>(null);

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
						<BotaoVoltar destino="/#biblioteca" rotulo="Voltar para a biblioteca" />
					</div>
				</div>
			</main>
		);
	}

	const { perfil, eu } = estado;
	const ajuste = ajusteSeguir?.autorId === perfil.id ? ajusteSeguir : null;
	const seguindo = ajuste?.following ?? perfil.following;
	const seguidores = ajuste?.followersCount ?? perfil.followersCount;
	const seguindoCount = ajuste?.followingCount ?? perfil.followingCount;
	const alternar = async (): Promise<void> => {
		if (sessao.status !== "autenticado") {
			setPedindoLogin(true);
			return;
		}

		if (salvandoSeguir) {
			return;
		}

		setSalvandoSeguir(true);
		setErroSeguir(null);

		const resultado = await alternarSeguir(perfil.id, !seguindo);

		if (resultado.ok) {
			setAjusteSeguir({
				autorId: perfil.id,
				following: resultado.following,
				followersCount: resultado.followersCount,
				followingCount: resultado.followingCount,
			});
		} else if (
			resultado.codigo === "nao_autenticado" ||
			resultado.codigo === "sessao_invalida"
		) {
			setPedindoLogin(true);
		} else {
			setErroSeguir(resultado.motivo);
		}

		setSalvandoSeguir(false);
	};
	const nome = perfil.name?.trim() || "Autor sem nome";
	const inicial = nome.slice(0, 1).toUpperCase();
	const handle = perfil.username?.trim() || null;
	const bio = perfil.bio?.trim() || null;

	return (
		<main className="min-h-[var(--altura-conteudo)] bg-[var(--background)] px-6 py-16 text-[var(--foreground)]">
			<div className="mx-auto max-w-4xl">
				<div className="mb-10 flex flex-wrap items-center gap-4">
					<BotaoVoltar destino="/#biblioteca" rotulo="Voltar para a biblioteca" />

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
						{handle ? (
							// O handle e o endereco publico do autor: mostrar deixa a pessoa
							// saber o que divulgar. Vem sem `@` da API e o desenho o poe.
							<p className="text-sm text-[var(--muted)]" data-testid="handle-do-autor">
								@{handle}
							</p>
						) : null}
						<p className="text-sm text-[var(--muted)]" data-testid="total-de-zines">
							{eu
								? perfil.zines.length === 1
									? "1 zine seu"
									: `${perfil.zines.length} zines seus`
								: perfil.zines.length === 1
									? "1 zine publico"
									: `${perfil.zines.length} zines publicos`}
						</p>
						<div
							className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[var(--muted)]"
							data-testid="contagens-de-conexoes"
						>
							<button
								type="button"
								onClick={() => setListaAberta("followers")}
								className="transition hover:text-[var(--purple-dark)] hover:underline"
								aria-label="Ver seguidores"
							>
								<strong className="text-[var(--foreground)]">{seguidores}</strong>{" "}
								{seguidores === 1 ? "seguidor" : "seguidores"}
							</button>
							<button
								type="button"
								onClick={() => setListaAberta("following")}
								className="transition hover:text-[var(--purple-dark)] hover:underline"
								aria-label="Ver quem este autor segue"
							>
								<strong className="text-[var(--foreground)]">{seguindoCount}</strong>{" "}
								seguindo
							</button>
						</div>
					</div>

					{eu ? (
						// So aparece para o dono. A permissao nao depende disto: a API de
						// edicao nem aceita id, entao esconder o botao e conveniencia.
						<Link
							href="/Perfil/editar"
							className="ml-auto flex shrink-0 items-center gap-1.5 rounded-full border border-zinc-400 px-4 py-1.5 text-sm font-semibold text-[var(--foreground)] transition hover:border-[var(--purple-dark)] hover:text-[var(--purple-dark)] dark:border-zinc-600"
							data-testid="botao-editar-perfil"
						>
							<HiOutlinePencil aria-hidden className="h-4 w-4 shrink-0" />
							Editar perfil
						</Link>
					) : (
						<div className="ml-auto shrink-0">
							{sessao.status === "autenticado" ? (
								<BotaoSeguir
									seguindo={seguindo}
									onToggle={() => void alternar()}
									carregando={salvandoSeguir}
								/>
							) : sessao.status === "anonimo" ? (
								<button
									type="button"
									onClick={() => setPedindoLogin(true)}
									className="rounded-full border border-[var(--purple-dark)] px-4 py-1.5 text-sm font-semibold text-[var(--purple-dark)] transition hover:bg-[var(--purple-dark)] hover:text-white"
								>
									Entrar para seguir
								</button>
							) : null}
						</div>
					)}
				</div>

				{erroSeguir ? (
					<p role="alert" className="mb-6 text-sm text-red-600 dark:text-red-400">
						{erroSeguir}
					</p>
				) : null}

				{bio ? (
					// `whitespace-pre-line` respeita as quebras que o autor digitou; o texto
					// sai como texto, nunca como HTML, entao nao ha o que escapar na tela.
					<p className="mb-10 max-w-2xl whitespace-pre-line text-[var(--muted)]" data-testid="bio-do-autor">
						{bio}
					</p>
				) : null}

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

			{listaAberta ? (
				<ListaDeConexoes
					autorId={perfil.id}
					autorNome={nome}
					tipoInicial={listaAberta}
					followersCount={seguidores}
					followingCount={seguindoCount}
					onFechar={() => setListaAberta(null)}
				/>
			) : null}

			{pedindoLogin ? (
				<AvisoLogin
					onFechar={() => setPedindoLogin(false)}
					descricao="Entre com sua conta Google para seguir este autor. Quem você segue aparece na sua conta em qualquer navegador."
				/>
			) : null}
		</main>
	);
}
