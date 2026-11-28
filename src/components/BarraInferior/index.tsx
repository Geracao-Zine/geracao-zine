"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState, type JSX } from "react";
import { GrMenu, GrClose } from "react-icons/gr";
import { HiOutlineHome } from "react-icons/hi2";
import logo from "@/assets/GeraçãoZine.png";
import BotaoEntrar from "@/components/BotaoEntrar";
import NavLinks from "@/components/NavLinks";
import { useSecoesAtivas } from "@/components/BarraInferior/secoes";

/**
 * Barra de navegacao do celular.
 *
 * E a unica barra do celular: home, as secoes da pagina atual e o menu moram
 * todas aqui, no alcance do polegar. O logo sai daqui porque a home passa a ser
 * o icone de casa. A partir de `md` a barra desaparece e a Navbar assume, com o
 * logo no lugar.
 */
export default function BarraInferior(): JSX.Element {
	const caminho = usePathname();
	const secoes = useSecoesAtivas();
	const [aberto, setAberto] = useState(false);
	const inicio = caminho === "/";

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
					{secoes ?? <span className="sr-only">Sem secoes nesta pagina</span>}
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
					<div className="flex items-center justify-between px-4 py-3">
						<Image width={72} height={72} alt="logotipo geracao zine" src={logo} />
						<button type="button" onClick={() => setAberto(false)} aria-label="Fechar menu">
							<GrClose aria-hidden size={24} />
						</button>
					</div>

					<div className="flex flex-1 flex-col items-center justify-center gap-8 text-lg font-semibold">
						<NavLinks onClick={() => setAberto(false)} />
						<BotaoEntrar onNavegar={() => setAberto(false)} />
					</div>
				</div>
			) : null}
		</>
	);
}
