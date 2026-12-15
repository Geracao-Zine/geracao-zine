"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { JSX } from "react";
import type { IconType } from "react-icons";
import {
        HiOutlineBookOpen,
        HiOutlineBookmark,
        HiOutlineGift,
        HiOutlinePencilSquare,
        HiOutlineRectangleStack,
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

const CRIAR: Destino = { href: "/Create", rotulo: "Criar meu Zine", icone: HiOutlinePencilSquare };
const BIBLIOTECA: Destino = { href: "/Library", rotulo: "Biblioteca", icone: HiOutlineBookOpen };
const APOIE: Destino = { href: "/Support", rotulo: "Apoie", icone: HiOutlineGift };

const MEUS_ZINES: Destino = {
        href: "/Library?aba=meus",
        rotulo: "Meus zines",
        icone: HiOutlineRectangleStack,
};
const FAVORITOS: Destino = {
        href: "/Library?aba=favoritos",
        rotulo: "Favoritos",
        icone: HiOutlineBookmark,
};

const DESTINOS: Destino[] = [CRIAR, BIBLIOTECA, APOIE];
const DESTINOS_DA_CONTA: Destino[] = [MEUS_ZINES, FAVORITOS];

function estaAtivo(caminho: string, href: string): boolean {
        // O editor e a continuacao de "Criar meu Zine": o item fica aceso durante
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

                                {conta ? (
                                        <>
                                                <div className="my-1 border-t border-zinc-200 dark:border-zinc-700" />
                                                <p className="mb-1 px-3 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
                                                        Sua conta
                                                </p>
                                                {DESTINOS_DA_CONTA.map((destino) => {
                                                        const Icone = destino.icone;

                                                        return (
                                                                <Link
                                                                        key={destino.href}
                                                                        href={destino.href}
                                                                        onClick={onClick}
                                                                        className="
                                                                                flex items-center gap-3 rounded-xl px-3 py-2.5
                                                                                text-base font-medium text-[var(--foreground)]
                                                                                transition-colors hover:bg-zinc-900/5 dark:hover:bg-white/10
                                                                        "
                                                                >
                                                                        <Icone
                                                                                aria-hidden
                                                                                className="h-5 w-5 shrink-0 text-[var(--muted)]"
                                                                        />
                                                                        {destino.rotulo}
                                                                </Link>
                                                        );
                                                })}
                                        </>
                                ) : null}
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
