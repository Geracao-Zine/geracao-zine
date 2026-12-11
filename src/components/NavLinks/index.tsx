"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { JSX } from "react";
import type { IconType } from "react-icons";
import { HiOutlineBookOpen, HiOutlineGift, HiOutlinePencilSquare } from "react-icons/hi2";

type Props = {
        onClick?: () => void;
        /**
         * `menu` desenha as opcoes como linhas do menu do desktop. O padrao
         * `topo` desenha so os rotulos, como links da navbar.
         */
        variante?: "topo" | "menu";
};

type Destino = {
        href: string;
        rotulo: string;
        icone: IconType;
};

const CRIAR: Destino = { href: "/Create", rotulo: "Criar meu Zine", icone: HiOutlinePencilSquare };
const BIBLIOTECA: Destino = { href: "/Library", rotulo: "Biblioteca", icone: HiOutlineBookOpen };
const APOIE: Destino = { href: "/Support", rotulo: "Apoie", icone: HiOutlineGift };

const DESTINOS: Destino[] = [CRIAR, BIBLIOTECA, APOIE];

function estaAtivo(caminho: string, href: string): boolean {
        // O editor e a continuacao de "Criar meu Zine": o item fica aceso durante
        // o fluxo em vez de o menu parecer desligado.
        return caminho === href || (href === "/Create" && caminho === "/Editor");
}

/**
 * Destinos de navegacao do desktop. A barra inferior do celular tem os seus
 * proprios cinco destinos e nao usa este componente.
 */
export default function NavLinks({ onClick, variante = "topo" }: Props): JSX.Element {
        const caminho = usePathname();

        if (variante === "menu") {
                return (
                        <nav aria-label="Menu principal" className="w-full">
                                {DESTINOS.map((destino) => {
                                        const Icone = destino.icone;
                                        const selecionado = estaAtivo(caminho, destino.href);

                                        return (
                                                <Link
                                                        key={destino.href}
                                                        href={destino.href}
                                                        onClick={onClick}
                                                        aria-current={selecionado ? "page" : undefined}
                                                        className={`
                                                                flex items-center gap-3 rounded-xl px-3 py-2.5
                                                                text-base transition-colors
                                                                hover:bg-zinc-900/5 dark:hover:bg-white/10
                                                                ${selecionado
                                                                        ? "font-semibold text-[var(--accent)]"
                                                                        : "font-medium text-[var(--foreground)]"}
                                                        `}
                                                >
                                                        <Icone
                                                                aria-hidden
                                                                className={`h-5 w-5 shrink-0 ${
                                                                        selecionado ? "" : "text-[var(--muted)]"
                                                                }`}
                                                        />
                                                        {destino.rotulo}
                                                </Link>
                                        );
                                })}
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
