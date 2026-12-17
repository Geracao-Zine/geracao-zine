"use client";

import { useRouter } from "next/navigation";
import type { JSX } from "react";
import { useEffect, useState } from "react";
import BotaoVoltar from "@/components/BotaoVoltar";
import { useSession } from "@/hooks/useSession";
import { recortarParaAvatar } from "@/lib/imagens/avatar-image";
import { enviarImagem, urlDaImagem } from "@/lib/imagens/client";
import {
	obterPerfilProprio,
	salvarPerfil,
	type PerfilProprio,
} from "@/lib/zines/client";

const CAMPO = `
	w-full rounded-lg border border-zinc-400 bg-white px-3 py-2 text-[var(--foreground)] transition
	focus:outline-none focus:ring-2 focus:ring-[var(--purple-dark)] dark:border-zinc-600 dark:bg-zinc-900
`;

type Estado =
	| { fase: "carregando" }
	| { fase: "erro"; motivo: string }
	| { fase: "pronto" };

function CameraIcon(): JSX.Element {
	return (
		<svg
			aria-hidden="true"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="2"
			strokeLinecap="round"
			strokeLinejoin="round"
			className="h-6 w-6"
		>
			<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3Z" />
			<circle cx="12" cy="13" r="3" />
		</svg>
	);
}

/**
 * Edicao do perfil do dono.
 *
 * A tela nao decide quem pode editar: a API grava sempre na conta da sessao e
 * responde 401 para quem chegou aqui sem estar logado.
 */
export default function EditarPerfilPage(): JSX.Element {
	const roteador = useRouter();
	const { sessao } = useSession();
	const [estado, setEstado] = useState<Estado>({ fase: "carregando" });
	const [perfil, setPerfil] = useState<PerfilProprio | null>(null);
	const [nome, setNome] = useState("");
	const [bio, setBio] = useState("");
	const [handle, setHandle] = useState("");
	const [publico, setPublico] = useState(true);
	const [avatarAssetId, setAvatarAssetId] = useState<string | null>(null);
	const [enviandoAvatar, setEnviandoAvatar] = useState(false);
	const [erroAvatar, setErroAvatar] = useState<string | null>(null);
	const [erro, setErro] = useState<string | null>(null);
	const [salvando, setSalvando] = useState(false);

	useEffect(() => {
		let vivo = true;

		void obterPerfilProprio().then((resultado) => {
			if (!vivo) {
				return;
			}

			if (!resultado.ok) {
				setEstado({ fase: "erro", motivo: resultado.motivo });
				return;
			}

			const p = resultado.perfil;

			setPerfil(p);
			setNome(p.displayName ?? "");
			setBio(p.bio ?? "");
			setHandle(p.username ?? "");
			setPublico(p.profilePublic);
			setAvatarAssetId(p.avatarAssetId);
			setEstado({ fase: "pronto" });
		});

		return () => {
			vivo = false;
		};
	}, []);

	const trocarAvatar = async (evento: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
		const arquivo = evento.target.files?.[0];

		// Limpa a selecao para que escolher o mesmo arquivo de novo dispare o evento.
		evento.target.value = "";

		if (!arquivo) {
			return;
		}

		setErroAvatar(null);
		setEnviandoAvatar(true);

		const recortada = await recortarParaAvatar(arquivo);
		const enviada = await enviarImagem(recortada);

		setEnviandoAvatar(false);

		if (!enviada.ok) {
			setErroAvatar(enviada.motivo);
			return;
		}

		// O asset ja e desta conta: a API so recusa id de outra pessoa, entao gravar
		// aqui e seguro e a foto aparece antes de salvar o resto do formulario.
		const resultado = await salvarPerfil({ avatarAssetId: enviada.imagem.id });

		if (!resultado.ok) {
			setErroAvatar(resultado.motivo);
			return;
		}

		setAvatarAssetId(enviada.imagem.id);
	};

	const removerAvatar = async (): Promise<void> => {
		setErroAvatar(null);
		setEnviandoAvatar(true);

		const resultado = await salvarPerfil({ avatarAssetId: null });

		setEnviandoAvatar(false);

		if (!resultado.ok) {
			setErroAvatar(resultado.motivo);
			return;
		}

		setAvatarAssetId(null);
	};

	const salvar = async (evento: React.FormEvent<HTMLFormElement>): Promise<void> => {
		evento.preventDefault();
		setErro(null);
		setSalvando(true);

		const resultado = await salvarPerfil({
			// Vazio vira `null`: e assim que a API entende "voltar ao nome da conta".
			displayName: nome.trim() || null,
			bio: bio.trim() || null,
			username: handle.trim() || null,
			profilePublic: publico,
		});

		setSalvando(false);

		if (!resultado.ok) {
			setErro(resultado.motivo);
			return;
		}

		// Ver o resultado e a confirmacao de que gravou, melhor que um aviso que some.
		roteador.push(`/Perfil/${resultado.perfil.id}`);
	};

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
					<p role="alert" className="mb-6 text-[var(--foreground)]" data-testid="erro-do-perfil">
						{estado.motivo}
					</p>
					<div className="flex justify-center">
						<BotaoVoltar destino="/#biblioteca" rotulo="Voltar para a biblioteca" />
					</div>
				</div>
			</main>
		);
	}

	const nomeDaConta = perfil?.name ?? null;
	const nomeExibido = nome.trim() || nomeDaConta || perfil?.email || "?";
	const inicial = nomeExibido.slice(0, 1).toUpperCase();
	// Previa local do asset recem-enviado: a foto aparece antes de recarregar o perfil.
	const avatarPreview = avatarAssetId ? urlDaImagem(avatarAssetId) : (perfil?.avatarUrl ?? null);

	return (
		<main className="min-h-[var(--altura-conteudo)] bg-[var(--background)] px-6 py-16 text-[var(--foreground)]">
			<div className="mx-auto max-w-2xl">
				<div className="mb-8 flex items-center gap-4">
					<BotaoVoltar destino={`/Perfil/${perfil?.id ?? ""}`} rotulo="Voltar para o perfil" />
					<h1 className="text-3xl font-bold">Editar perfil</h1>
				</div>

				<form onSubmit={salvar} className="space-y-6">
					<div className="flex items-center gap-5">
						<div className="relative">
							{avatarPreview ? (
								// eslint-disable-next-line @next/next/no-img-element
								<img
									src={avatarPreview}
									alt=""
									className="h-20 w-20 rounded-full border border-zinc-300 object-cover dark:border-zinc-700"
									data-testid="avatar-do-perfil-em-edicao"
								/>
							) : (
								<span
									aria-hidden="true"
									className="flex h-20 w-20 items-center justify-center rounded-full border border-zinc-300 bg-[var(--accent-solid)] text-2xl font-semibold text-white dark:border-zinc-700"
									data-testid="avatar-do-perfil-em-edicao"
								>
									{inicial}
								</span>
							)}

							{/* O rotulo cobre a foto inteira: clicar em qualquer ponto dela abre o seletor. */}
							<label
								htmlFor="perfil-avatar"
								className="absolute inset-0 flex cursor-pointer items-center justify-center rounded-full bg-black/50 text-white opacity-0 transition hover:opacity-100 focus-within:opacity-100"
							>
								<CameraIcon />
								<span className="sr-only">Trocar foto de perfil</span>
							</label>
							<input
								id="perfil-avatar"
								type="file"
								accept="image/png,image/jpeg"
								className="sr-only"
								onChange={(e) => void trocarAvatar(e)}
								disabled={enviandoAvatar}
								data-testid="campo-avatar"
							/>
						</div>

						<div className="min-w-0 space-y-1.5">
							<p className="text-sm font-semibold">Foto de perfil</p>
							<p className="text-xs text-[var(--muted)]">
								{avatarAssetId
									? "Usando a foto que voce escolheu."
									: "Usando a foto da sua conta Google."}
							</p>
							{enviandoAvatar ? (
								<p className="text-xs text-[var(--muted)]" data-testid="avatar-enviando">
									Enviando…
								</p>
							) : null}
							{avatarAssetId ? (
								<button
									type="button"
									onClick={() => void removerAvatar()}
									disabled={enviandoAvatar}
									className="text-xs font-semibold underline disabled:opacity-50"
									data-testid="botao-remover-avatar"
								>
									Voltar para a foto do Google
								</button>
							) : null}
							{erroAvatar ? (
								<p role="alert" className="text-xs text-red-600 dark:text-red-400" data-testid="erro-do-avatar">
									{erroAvatar}
								</p>
							) : null}
						</div>
					</div>

					<div className="space-y-1.5">
						<label className="text-sm font-semibold" htmlFor="perfil-nome">
							Nome de exibicao
						</label>
						<input
							id="perfil-nome"
							type="text"
							maxLength={60}
							className={CAMPO}
							placeholder={nomeDaConta ?? "Como voce quer ser chamado"}
							value={nome}
							onChange={(e) => setNome(e.target.value)}
							data-testid="campo-nome"
						/>
						<p className="text-xs text-[var(--muted)]">
							Vazio usa o nome da sua conta
							{nomeDaConta ? ` (${nomeDaConta})` : ""}.
						</p>
					</div>

					<div className="space-y-1.5">
						<label className="text-sm font-semibold" htmlFor="perfil-handle">
							@ publico
						</label>
						<div className="flex items-center gap-1">
							<span aria-hidden="true" className="text-[var(--muted)]">@</span>
							<input
								id="perfil-handle"
								type="text"
								maxLength={30}
								className={CAMPO}
								placeholder="seu-nome"
								autoCapitalize="none"
								spellCheck={false}
								value={handle}
								onChange={(e) => setHandle(e.target.value)}
								data-testid="campo-handle"
							/>
						</div>
						<p className="text-xs text-[var(--muted)]">
							3 a 30 caracteres, comecando por letra. Sem @ a tag usa o nome.
						</p>
					</div>

					<div className="space-y-1.5">
						<label className="text-sm font-semibold" htmlFor="perfil-bio">
							Bio
						</label>
						<textarea
							id="perfil-bio"
							rows={4}
							maxLength={280}
							className={CAMPO}
							placeholder="Uma linha sobre voce e o que voce publica"
							value={bio}
							onChange={(e) => setBio(e.target.value)}
							data-testid="campo-bio"
						/>
						<p className="text-xs text-[var(--muted)]">{bio.length}/280</p>
					</div>

					<div className="space-y-1.5">
						<label className="text-sm font-semibold" htmlFor="perfil-email">
							Email
						</label>
						<input
							id="perfil-email"
							type="email"
							readOnly
							className={`${CAMPO} cursor-not-allowed opacity-70`}
							value={sessao.status === "autenticado" ? sessao.user.email : ""}
							data-testid="campo-email"
						/>
					</div>

					<label className="flex items-start gap-3 rounded-2xl border border-zinc-300 p-4 dark:border-zinc-700">
						<input
							type="checkbox"
							checked={publico}
							onChange={(e) => setPublico(e.target.checked)}
							className="mt-1 h-4 w-4"
							data-testid="campo-publico"
						/>
						<span>
							<span className="block font-semibold">Perfil publico</span>
							<span className="block text-sm text-[var(--muted)]">
								Desligado, seu perfil deixa de abrir para outras pessoas. Seus zines
								publicos continuam no ar e com o seu nome — some o perfil, nao o credito.
							</span>
						</span>
					</label>

					{erro ? (
						<p role="alert" className="text-sm text-red-600 dark:text-red-400" data-testid="erro-ao-salvar">
							{erro}
						</p>
					) : null}

					<div className="flex justify-end">
						<button
							type="submit"
							disabled={salvando}
							className="rounded-full bg-[var(--purple-dark)] px-6 py-2 font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
							data-testid="botao-salvar-perfil"
						>
							{salvando ? "Salvando…" : "Salvar"}
						</button>
					</div>
				</form>
			</div>
		</main>
	);
}
