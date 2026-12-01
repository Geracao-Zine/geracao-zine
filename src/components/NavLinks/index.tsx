"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { JSX } from "react";
import type { IconType } from "react-icons";
import { HiOutlineBookOpen, HiOutlineHeart, HiOutlinePencilSquare } from "react-icons/hi2";

type Props = {
	onClick?: () => void;
	/** `barra` desenha o menu principal no meio da barra inferior do celular. */
	variante?: "topo" | "barra";
};

type Destino = {
	href: string;
	rotulo: string;
	curto: string;
	icone: IconType;
};

const DESTINOS: Destino[] = [
	{ href: "/Create", rotulo: "Criar meu Zine", curto: "Criar", icone: HiOutlinePencilSquare },
	{ href: "/Library", rotulo: "Explorar biblioteca", curto: "Biblioteca", icone: HiOutlineBookOpen },
	{ href: "/Support", rotulo: "Apoie", curto: "Apoie", icone: HiOutlineHeart },
];

function estaAtivo(caminho: string, href: string): boolean {
	// O editor e a continuacao de "Criar meu Zine": o item fica aceso durante
	// o fluxo em vez de o menu parecer desligado.
	return caminho === href || (href === "/Create" && caminho === "/Editor");
}

/**
 * Destinos de navegacao do site. Fica fora da Navbar porque o menu de
 * hamburguer e a barra inferior do celular mostram os mesmos destinos.
 */
export default function NavLinks({ onClick, variante = "topo" }: Props): JSX.Element {
	const caminho = usePathname();

	if (variante === "barra") {
		return (
			<nav aria-label="Menu principal" className="w-full">
				<div className="grid h-full grid-cols-3">
					{DESTINOS.map((destino) => {
						const Icone = destino.icone;
						const selecionado = estaAtivo(caminho, destino.href);

						return (
							<Link
								key={destino.href}
								href={destino.href}
								aria-current={selecionado ? "page" : undefined}
								className={`
									flex min-w-0 flex-col items-center justify-center gap-1 px-1 py-2
									text-[0.7rem] transition
									${selecionado
										? "font-semibold text-[var(--accent)]"
										: "font-medium text-[var(--muted)]"}
								`}
							>
								<Icone aria-hidden className="h-6 w-6 shrink-0" />
								<span className="max-w-full truncate">{destino.curto}</span>
							</Link>
						);
					})}
				</div>
			</nav>
		);
	}

	return (
		<>
			{DESTINOS.map((destino) => (
				<Link
					key={destino.href}
					href={destino.href}
					onClick={onClick}
					className="rounded-full px-3 py-1.5 transition-colors hover:text-[var(--accent-warm)]"
				>
					{destino.rotulo}
				</Link>
			))}
		</>
	);
}
