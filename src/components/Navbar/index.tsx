"use client";
import Link from "next/link";
import Image from "next/image";
import logo_fundo_transparente from "@/assets/GeraçãoZine.png";
import { useEffect, useRef } from "react";
import BotaoEntrar from "@/components/BotaoEntrar";
import MenuDoPerfil from "@/components/MenuDoPerfil";
import NavLinks from "@/components/NavLinks";
import { useSession } from "@/hooks/useSession";

/**
 * Barra do topo, so a partir de `md`.
 *
 * No celular ela nao aparece: home e menu vivem na BarraInferior. Duplicar as
 * duas barras faria a tela perder altura util em troca de nada.
 */
const Navbar: React.FC = () => {
	const navRef = useRef<HTMLDivElement>(null);
	const { sessao } = useSession();

	useEffect(() => {
		const el = navRef.current;
		if (!el) return;

		const aplicar = (): void => {
			document.documentElement.style.setProperty("--navbar-height", `${el.offsetHeight}px`);
		};

		aplicar();

		// zoom, fonte base maior ou reflow mudam a altura depois do mount
		const observador = new ResizeObserver(aplicar);
		observador.observe(el);
		return () => observador.disconnect();
	}, []);

	return (
		<header
			ref={navRef}
			className="
				hidden md:block w-full fixed top-0 left-0 z-50
				bg-[var(--background)]
				border-b border-zinc-400 dark:border-zinc-600
				text-[var(--foreground)]
			"
		>
			<div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
				<Link href="/">
					<Image
						width={44}
						height={44}
						alt="logotipo geracao zine"
						src={logo_fundo_transparente}
						className="drop-shadow-sm"
					/>
				</Link>

				<nav className="flex items-center gap-6 text-sm font-semibold">
					<NavLinks />
					{sessao.status === "autenticado" ? <MenuDoPerfil /> : <BotaoEntrar />}
				</nav>
			</div>
		</header>
	);
};

export default Navbar;
