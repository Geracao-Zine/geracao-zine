"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState, type JSX } from "react";
import {
	LuBookmark,
	LuCompass,
	LuGift,
	LuHouse,
	LuLogOut,
	LuPlus,
	LuSettings,
	LuUser,
	LuX,
} from "react-icons/lu";
import logo from "@/assets/logo_transparente.png";
import AvatarDoUsuario from "@/components/AvatarDoUsuario";
import BotaoEntrar from "@/components/BotaoEntrar";
import ModalSair from "@/components/BotaoEntrar/ModalSair";
import MenuDoPerfil from "@/components/MenuDoPerfil";
import NavLinks from "@/components/NavLinks";
import { useSession } from "@/hooks/useSession";

const ITEM = "group flex min-w-0 flex-col items-center justify-center gap-1 px-1 py-2 text-[0.7rem] transition duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--accent)] motion-safe:active:scale-95";
const ATIVO = "font-semibold text-[var(--accent)]";
const INATIVO = "font-medium text-[var(--muted)] hover:text-[var(--foreground)]";

type Props = {
	abaAtual: string | null;
};

/**
 * Barra de navegacao do celular.
 *
 * Cinco destinos fixos, no alcance do polegar: Inicio, Explorar, Criar, Salvos
 * (ou Apoie, sem conta) e Menu. O Menu mostra o avatar da conta e abre a folha
 * com navegacao, perfil, configuracoes e saida, como o menu do desktop. A partir
 * de `md` a barra desaparece e a Navbar assume.
 */
function BarraInferiorConteudo({ abaAtual }: Props): JSX.Element {
	const caminho = usePathname();
	const { sessao, desconectar } = useSession();
	const [aberto, setAberto] = useState(false);
	const [confirmandoSaida, setConfirmandoSaida] = useState(false);
	const [saindo, setSaindo] = useState(false);
	const autenticado = sessao.status === "autenticado";
	const nomeDaConta =
		sessao.status === "autenticado" ? sessao.user.name?.trim() || sessao.user.email : null;

	const inicio = caminho === "/";
	const explorar = caminho === "/Library" && abaAtual !== "favoritos";
	const criar = caminho === "/Create" || caminho === "/Editor";
	const salvos = caminho === "/Library" && abaAtual === "favoritos";
	const apoie = caminho === "/Support";
	const menuAtivo = aberto || caminho.startsWith("/Perfil") || caminho === "/Configuracoes";

	const confirmarSaida = useCallback(async (): Promise<void> => {
		setSaindo(true);

		try {
			await desconectar();
			setConfirmandoSaida(false);
			setAberto(false);
		} finally {
			setSaindo(false);
		}
	}, [desconectar]);

	useEffect(() => {
		if (!aberto) {
			return;
		}

		const fecharNoEsc = (evento: KeyboardEvent): void => {
			if (evento.key === "Escape") {
				setAberto(false);
			}
		};

		document.addEventListener("keydown", fecharNoEsc);
		return () => document.removeEventListener("keydown", fecharNoEsc);
	}, [aberto]);

	return (
		<>
			<nav
				aria-label="Navegacao principal"
				className="
					fixed inset-x-0 bottom-0 z-50 border-t border-zinc-400
					bg-[var(--background)] pb-[env(safe-area-inset-bottom)]
					dark:border-zinc-600
					md:hidden
				"
			>
				<div className="grid h-full grid-cols-5">
					<Link
						href="/"
						aria-current={inicio ? "page" : undefined}
						className={`${ITEM} ${inicio ? ATIVO : INATIVO}`}
					>
						<LuHouse aria-hidden className="h-6 w-6 shrink-0 transition-transform duration-200 motion-safe:group-hover:scale-110" strokeWidth={1.75} />
						<span>Início</span>
					</Link>

					<Link
						href="/Library"
						aria-current={explorar ? "page" : undefined}
						className={`${ITEM} ${explorar ? ATIVO : INATIVO}`}
					>
						<LuCompass aria-hidden className="h-6 w-6 shrink-0 transition-transform duration-200 motion-safe:group-hover:scale-110" strokeWidth={1.75} />
						<span>Explorar</span>
					</Link>

					<Link
						href="/Create"
						aria-current={criar ? "page" : undefined}
						className={`${ITEM} ${criar ? ATIVO : INATIVO}`}
					>
						<span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--orange)] text-[var(--on-orange)] transition-transform duration-200 motion-safe:group-hover:scale-105">
							<LuPlus aria-hidden className="h-4 w-4 transition-transform duration-200 motion-safe:group-hover:scale-110" strokeWidth={2} />
						</span>
						<span>Criar</span>
					</Link>

					{autenticado ? (
						<Link
							href="/Library?aba=favoritos"
							aria-current={salvos ? "page" : undefined}
							className={`${ITEM} ${salvos ? ATIVO : INATIVO}`}
						>
							<LuBookmark aria-hidden className="h-6 w-6 shrink-0 transition-transform duration-200 motion-safe:group-hover:scale-110" strokeWidth={1.75} />
							<span>Salvos</span>
						</Link>
					) : (
						<Link
							href="/Support"
							aria-current={apoie ? "page" : undefined}
							className={`${ITEM} ${apoie ? ATIVO : INATIVO}`}
						>
							<LuGift aria-hidden className="h-6 w-6 shrink-0 transition-transform duration-200 motion-safe:group-hover:scale-110" strokeWidth={1.75} />
							<span>Apoie</span>
						</Link>
					)}

					<button
						type="button"
						onClick={() => setAberto(true)}
						aria-expanded={aberto}
						aria-controls="menu-conta"
						aria-label={nomeDaConta ? `Abrir menu de ${nomeDaConta}` : "Abrir menu"}
						className={`${ITEM} ${menuAtivo ? ATIVO : INATIVO}`}
					>
						{sessao.status === "autenticado" ? (
							<AvatarDoUsuario
								user={sessao.user}
								className="h-6 w-6 text-[0.6rem] transition-transform duration-200 motion-safe:group-hover:scale-110"
							/>
						) : (
							<span
								aria-hidden="true"
								className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-zinc-300 bg-[var(--accent-solid)] text-white transition-transform duration-200 motion-safe:group-hover:scale-110 dark:border-zinc-700"
							>
								<LuUser aria-hidden className="h-4 w-4" strokeWidth={1.75} />
							</span>
						)}
						<span>Menu</span>
					</button>
				</div>
			</nav>

			{aberto ? (
				<div
					id="menu-conta"
					role="dialog"
					aria-modal="true"
					aria-label="Menu"
					className="fixed inset-0 z-[60] flex flex-col bg-[var(--background)] text-[var(--foreground)] md:hidden"
				>
					{/* Cabecalho: marca, conta e o X. A conta fica aqui porque e o
					    conteudo que precisa estar a vista sempre que a folha abre. */}
					<div className="flex shrink-0 items-center gap-3 px-4 py-3">
						<Link href="/" onClick={() => setAberto(false)} className="shrink-0">
							<Image width={72} height={54} alt="logotipo geracao zine" src={logo} />
						</Link>

						{sessao.status === "autenticado" ? (
							<MenuDoPerfil onNavegar={() => setAberto(false)} />
						) : (
							<p className="flex-1 text-base font-semibold">Conta</p>
						)}

						<button
							type="button"
							onClick={() => setAberto(false)}
							aria-label="Fechar menu"
							className="shrink-0 rounded-full p-1 transition-colors hover:bg-zinc-900/5 dark:hover:bg-white/10"
						>
							<LuX aria-hidden size={24} strokeWidth={1.75} />
						</button>
					</div>

					<div className="flex-1 overflow-y-auto px-5 pt-2">
						<section aria-labelledby="menu-mobile-navegacao" className="py-2">
							<p
								id="menu-mobile-navegacao"
								className="mb-1 px-3 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted)]"
							>
								Navegação
							</p>
							<NavLinks
								variante="menu"
								conta={autenticado}
								onClick={() => setAberto(false)}
							/>
						</section>

						{sessao.status !== "autenticado" ? (
							<section aria-label="Entrar na conta" className="py-4">
								<BotaoEntrar onNavegar={() => setAberto(false)} />
							</section>
						) : null}
					</div>

					{/* Rodape: o que fica no alcance do polegar. Configuracoes e Sair
					    sao acoes de saida do site, nao navegacao, por isso descem. */}
					{sessao.status === "autenticado" ? (
						<div className="shrink-0 border-t border-zinc-200 px-5 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3 dark:border-zinc-800">
							<Link
								href="/Configuracoes"
								onClick={() => setAberto(false)}
								className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-base font-medium text-[var(--foreground)] transition-colors hover:bg-zinc-900/5 dark:hover:bg-white/10"
							>
								<LuSettings
									aria-hidden
									className="h-5 w-5 shrink-0 text-[var(--muted)]"
									strokeWidth={1.75}
								/>
								Configurações
							</Link>

							<button
								type="button"
								onClick={() => setConfirmandoSaida(true)}
								className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-base font-medium text-[var(--accent-warm)] transition-colors hover:bg-zinc-900/5 dark:hover:bg-white/10"
							>
								<LuLogOut aria-hidden className="h-5 w-5 shrink-0" strokeWidth={1.75} />
								Sair
							</button>
						</div>
					) : null}
				</div>
			) : null}

			<ModalSair
				aberto={confirmandoSaida}
				ocupado={saindo}
				onCancelar={() => setConfirmandoSaida(false)}
				onConfirmar={() => void confirmarSaida()}
			/>
		</>
	);
}

function BarraInferiorComBusca(): JSX.Element {
	const busca = useSearchParams();
	return <BarraInferiorConteudo abaAtual={busca.get("aba")} />;
}

export default function BarraInferior(): JSX.Element {
	return (
		<Suspense fallback={<BarraInferiorConteudo abaAtual={null} />}>
			<BarraInferiorComBusca />
		</Suspense>
	);
}
