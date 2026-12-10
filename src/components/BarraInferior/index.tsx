"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState, type JSX } from "react";
import { GrMenu, GrClose } from "react-icons/gr";
import {
	HiOutlineArrowRightOnRectangle,
	HiOutlineCog6Tooth,
	HiOutlineHome,
} from "react-icons/hi2";
import logo from "@/assets/logo_transparente.png";
import BotaoEntrar from "@/components/BotaoEntrar";
import ModalSair from "@/components/BotaoEntrar/ModalSair";
import MenuDoPerfil from "@/components/MenuDoPerfil";
import NavLinks from "@/components/NavLinks";
import { useSession } from "@/hooks/useSession";

/**
 * Barra de navegacao do celular.
 *
 * E a unica barra do celular: home, o menu principal e o hamburguer moram
 * todos aqui, no alcance do polegar. O logo sai daqui porque a home passa a ser
 * o icone de casa. A partir de `md` a barra desaparece e a Navbar assume, com o
 * logo no lugar.
 */
export default function BarraInferior(): JSX.Element {
	const caminho = usePathname();
	const { sessao, desconectar } = useSession();
	const [aberto, setAberto] = useState(false);
	const [confirmandoSaida, setConfirmandoSaida] = useState(false);
	const [saindo, setSaindo] = useState(false);
	const inicio = caminho === "/";
	const autenticado = sessao.status === "autenticado";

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
					fixed inset-x-0 bottom-0 z-50 flex items-stretch border-t border-zinc-400
					bg-[var(--background)] pb-[env(safe-area-inset-bottom)]
					dark:border-zinc-600
					md:hidden
				"
			>
				<Link
					href="/"
					aria-current={inicio ? "page" : undefined}
					className={`
						flex w-16 shrink-0 flex-col items-center justify-center gap-1 py-2
						text-[0.7rem] font-medium transition
						${inicio ? "text-[var(--accent)]" : "text-[var(--muted)]"}
					`}
				>
					<HiOutlineHome aria-hidden className="h-6 w-6" />
					<span>Inicio</span>
				</Link>

				<div className="flex min-w-0 flex-1 items-center justify-center">
					<NavLinks variante="barra" autenticado={autenticado} />
				</div>

				<button
					type="button"
					onClick={() => setAberto(true)}
					aria-expanded={aberto}
					aria-controls="menu-celular"
					className="flex w-16 shrink-0 flex-col items-center justify-center gap-1 py-2 text-[0.7rem] font-medium text-[var(--muted)]"
				>
					<GrMenu aria-hidden size={24} />
					<span>Menu</span>
				</button>
			</nav>

			{aberto ? (
				<div
					id="menu-celular"
					role="dialog"
					aria-modal="true"
					aria-label="Menu do site"
					className="fixed inset-0 z-[60] flex flex-col bg-[var(--background)] text-[var(--foreground)] md:hidden"
				>
					{/* Cabecalho: marca, conta e o X. A conta fica aqui, e nao numa
					    secao, porque e o unico conteudo que precisa estar a vista
					    sempre que o menu abre. */}
					<div className="flex shrink-0 items-center gap-3 px-4 py-3">
						<Link href="/" onClick={() => setAberto(false)} className="shrink-0">
							<Image width={72} height={54} alt="logotipo geracao zine" src={logo} />
						</Link>

						{sessao.status === "autenticado" ? (
							<MenuDoPerfil onNavegar={() => setAberto(false)} />
						) : (
							<div className="flex-1" />
						)}

						<button
							type="button"
							onClick={() => setAberto(false)}
							aria-label="Fechar menu"
							className="shrink-0"
						>
							<GrClose aria-hidden size={24} />
						</button>
					</div>

					<div className="flex-1 overflow-y-auto px-5 pt-2">
						<section aria-labelledby="menu-navegacao" className="py-3">
							<p
								id="menu-navegacao"
								className="mb-1 px-3 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted)]"
							>
								Navegação
							</p>
							<NavLinks
								autenticado={autenticado}
								variante="menu"
								onClick={() => setAberto(false)}
						/>
						</section>

						{sessao.status !== "autenticado" ? (
							<>
								<hr className="border-t border-zinc-200 dark:border-zinc-800" />
								<section aria-label="Entrar na conta" className="py-4">
									<BotaoEntrar onNavegar={() => setAberto(false)} />
								</section>
							</>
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
								<HiOutlineCog6Tooth
									aria-hidden
									className="h-5 w-5 shrink-0 text-[var(--muted)]"
								/>
								Configurações
							</Link>

							<button
								type="button"
								onClick={() => setConfirmandoSaida(true)}
								className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-base font-medium text-[var(--accent-warm)] transition-colors hover:bg-zinc-900/5 dark:hover:bg-white/10"
							>
								<HiOutlineArrowRightOnRectangle aria-hidden className="h-5 w-5 shrink-0" />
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
