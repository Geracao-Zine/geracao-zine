import Link from "next/link";
import type { JSX } from "react";

type Props = {
	onClick?: () => void;
};

const LINKS = [
	{ href: "/Create", rotulo: "Criar meu Zine" },
	{ href: "/Library", rotulo: "Explorar biblioteca" },
	{ href: "/Support", rotulo: "Apoie" },
];

/**
 * Destinos de navegacao do site. Fica fora da Navbar porque o menu de
 * hamburguer da barra inferior do celular mostra os mesmos links.
 */
export default function NavLinks({ onClick }: Props): JSX.Element {
	return (
		<>
			{LINKS.map((link) => (
				<Link
					key={link.href}
					href={link.href}
					onClick={onClick}
					className="rounded-full px-3 py-1.5 transition-colors hover:text-[var(--accent-warm)]"
				>
					{link.rotulo}
				</Link>
			))}
		</>
	);
}
