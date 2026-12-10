"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { JSX } from "react";
import type { IconType } from "react-icons";
import { HiOutlineBookOpen, HiOutlineGift, HiOutlineHeart, HiOutlinePencilSquare } from "react-icons/hi2";

type Props = {
        onClick?: () => void;
        /**
         * `barra` desenha o menu principal no meio da barra inferior do celular.
         * `menu` desenha as mesmas opcoes como linhas do hamburguer.
         */
        variante?: "topo" | "barra" | "menu";
        /** No celular, troca "Apoie" por "Favoritos" para quem tem conta. */
        autenticado?: boolean;
};

type Destino = {
        href: string;
        rotulo: string;
        curto: string;
        icone: IconType;
};

const CRIAR: Destino = { href: "/Create", rotulo: "Criar meu Zine", curto: "Criar", icone: HiOutlinePencilSquare };
const BIBLIOTECA: Destino = { href: "/Library", rotulo: "Biblioteca", curto: "Biblioteca", icone: HiOutlineBookOpen };
const APOIE: Destino = { href: "/Support", rotulo: "Apoie", curto: "Apoie", icone: HiOutlineGift };
const FAVORITOS: Destino = {
        href: "/Library?aba=favoritos",
        rotulo: "Favoritos",
        curto: "Favoritos",
        icone: HiOutlineHeart,
};

const DESTINOS: Destino[] = [CRIAR, BIBLIOTECA, APOIE];
const DESTINOS_COM_CONTA: Destino[] = [CRIAR, BIBLIOTECA, FAVORITOS];

function estaAtivo(caminho: string, href: string): boolean {
        // O editor e a continuacao de "Criar meu Zine": o item fica aceso durante
        // o fluxo em vez de o menu parecer desligado.
        return caminho === href || (href === "/Create" && caminho === "/Editor");
}

/**
 * Destinos de navegacao do site. Fica fora da Navbar porque o menu de
 * hamburguer e a barra inferior do celular mostram os mesmos destinos.
 */
export default function NavLinks({
        onClick,
        variante = "topo",
        autenticado = false,
}: Props): JSX.Element {
        const caminho = usePathname();
        const destinos = autenticado ? DESTINOS_COM_CONTA : DESTINOS;

        if (variante === "menu") {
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

        if (variante === "barra") {
                return (
                        <nav aria-label="Menu principal" className="w-full">
                                <div className="grid h-full grid-flow-col auto-cols-fr">
                                        {destinos.map((destino) => {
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
                        {destinos.map((destino) => (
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
