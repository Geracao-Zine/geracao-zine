"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { JSX } from "react";
import type { IconType } from "react-icons";
import {
        HiOutlineBookOpen,
        HiOutlineGift,
        HiOutlineHeart,
        HiOutlinePencilSquare,
        HiOutlineSquare2Stack,
} from "react-icons/hi2";

type Props = {
        onClick?: () => void;
        /**
         * `menu` desenha as opcoes como linhas do menu do desktop. O padrao
         * `topo` desenha so os rotulos, como links da navbar.
         */
        variante?: "topo" | "menu";
        /** Inclui Meus zines e Favoritos no menu de quem esta logado. */
        conta?: boolean;
};

type Destino = {
        href: string;
        rotulo: string;
        icone: IconType;
};

const CRIAR: Destino = { href: "/Create", rotulo: "Criar zine", icone: HiOutlinePencilSquare };
const BIBLIOTECA: Destino = { href: "/Library", rotulo: "Biblioteca", icone: HiOutlineBookOpen };
const APOIE: Destino = { href: "/Support", rotulo: "Apoie", icone: HiOutlineGift };

const MEUS_ZINES: Destino = {
        href: "/Library?aba=meus",
        rotulo: "Meus zines",
        icone: HiOutlineSquare2Stack,
};
const FAVORITOS: Destino = {
        href: "/Library?aba=favoritos",
        rotulo: "Favoritos",
        icone: HiOutlineHeart,
};

const DESTINOS: Destino[] = [CRIAR, BIBLIOTECA, APOIE];
const DESTINOS_COM_CONTA: Destino[] = [CRIAR, BIBLIOTECA, MEUS_ZINES, FAVORITOS, APOIE];

function estaAtivo(caminho: string, href: string): boolean {
        // O editor e a continuacao de "Criar zine": o item fica aceso durante
        // o fluxo em vez de o menu parecer desligado.
        return caminho === href || (href === "/Create" && caminho === "/Editor");
}

/**
 * Destinos de navegacao compartilhados pelo menu do desktop e pelo menu do
 * celular. A variante `conta` acrescenta Meus zines e Favoritos.
 */
export default function NavLinks({ onClick, variante = "topo", conta = false }: Props): JSX.Element {
        const caminho = usePathname();

        if (variante === "menu") {
                const destinos = conta ? DESTINOS_COM_CONTA : DESTINOS;

                return (
                        <nav aria-label="Menu principal" className="w-full">
                                {destinos.map((destino) => {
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
