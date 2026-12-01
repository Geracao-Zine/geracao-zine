"use client";

import type { JSX } from "react";
import type { IconType } from "react-icons";
import { HiOutlineBookOpen, HiOutlineHeart, HiOutlineSquare2Stack } from "react-icons/hi2";

export type Aba = "biblioteca" | "meus" | "favoritos";

const ABAS: readonly Aba[] = ["biblioteca", "meus", "favoritos"];

/** Valida o `?aba=` que vem da URL: query string e texto livre, nao um tipo. */
export function isAba(valor: string | null): valor is Aba {
        return valor !== null && (ABAS as readonly string[]).includes(valor);
}

type Item = {
        aba: Aba;
        rotulo: string;
        icone: IconType;
};

const ITENS: Item[] = [
        { aba: "biblioteca", rotulo: "Biblioteca", icone: HiOutlineBookOpen },
        { aba: "meus", rotulo: "Meus", icone: HiOutlineSquare2Stack },
        { aba: "favoritos", rotulo: "Favoritos", icone: HiOutlineHeart },
];

/** Listas que so existem para quem tem conta: visitante nao tem o que abrir. */
const DA_CONTA: readonly Aba[] = ["meus", "favoritos"];

/** `true` para as abas que dependem de sessao ("Meus" e "Favoritos"). */
export function ehDaConta(aba: Aba): boolean {
        return DA_CONTA.includes(aba);
}

type Props = {
        aba: Aba;
        onSelect: (aba: Aba) => void;
        /**
         * `null` enquanto a sessao carrega (ou quando o servidor nao respondeu quem
         * entrou). Nao da para decidir se "Meus" e "Favoritos" existem, e chutar
         * "visitante" fazia o menu nascer com um item so e crescer depois.
         */
        autenticado: boolean | null;
};

/**
 * Secoes da biblioteca dentro da home.
 *
 * No celular e no desktop o desenho e o mesmo: uma faixa de abas acima da
 * lista. A barra inferior do layout nao muda de tela para tela.
 */
export default function LibraryNav({ aba, onSelect, autenticado }: Props): JSX.Element {
        // Sem saber quem entrou, os tres lugares ficam reservados: e o desenho final
        // de quem esta logado, entao resolver a sessao nao move nada na tela.
        const itens = autenticado === false ? ITENS.filter((item) => !ehDaConta(item.aba)) : ITENS;
        const conhecido = autenticado !== null;

        return (
                <nav
                        aria-label="Secoes da biblioteca"
                        aria-busy={conhecido ? undefined : true}
                        className="w-full md:mx-auto md:mb-8 md:w-fit md:rounded-full md:border md:border-zinc-400 md:dark:border-zinc-600"
                >
                        <div
                                role="tablist"
                                className={`grid h-full md:flex md:gap-1 md:p-1 ${
                                        itens.length === 3 ? "grid-cols-3" : "grid-cols-1"
                                }`}
                        >
                                {itens.map((item) => {
                                        const ativa = item.aba === aba;
                                        const Icone = item.icone;
                                        const classes = `
                                                flex min-w-0 flex-col items-center justify-center gap-1 px-1 py-2 transition
                                                md:flex-row md:gap-2 md:rounded-full md:px-4 md:py-1.5
                                                ${ativa
                                                        ? "text-[var(--accent)] md:bg-[var(--accent-solid)] md:text-white"
                                                        : "text-[var(--muted)] md:hover:text-[var(--accent)]"}`;
                                        const conteudo = (
                                                <>
                                                        <Icone aria-hidden className="h-6 w-6 shrink-0 md:h-5 md:w-5" />
                                                        <span
                                                                className={`
                                                                        max-w-full truncate text-[0.7rem] md:text-sm
                                                                        ${ativa ? "font-semibold" : "font-medium"}`}
                                                        >
                                                                        {item.rotulo}
                                                        </span>
                                                </>
                                        );

                                        // Placeholder do tamanho do item real: nao pula o layout e nao oferece
                                        // uma aba que talvez nao exista para quem esta vendo.
                                        if (!conhecido) {
                                                return (
                                                        <span
                                                                key={item.aba}
                                                                aria-hidden
                                                                className={`${classes} pointer-events-none animate-pulse opacity-40`}
                                                        >
                                                                {conteudo}
                                                        </span>
                                                );
                                        }

                                        return (
                                                <button
                                                        key={item.aba}
                                                        type="button"
                                                        role="tab"
                                                        aria-selected={ativa}
                                                        onClick={() => onSelect(item.aba)}
                                                        className={classes}
                                                >
                                                        {conteudo}
                                                </button>
                                        );
                                })}
                        </div>
                </nav>
        );
}
