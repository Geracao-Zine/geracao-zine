"use client";

import type { JSX } from "react";
import { HiHeart } from "react-icons/hi2";
import { numeroDeCurtidas, textoDeCurtidas } from "@/lib/zines/curtidas";

type Props = {
        /** Quantas contas favoritaram o zine. */
        total: number;
        className?: string;
        /** Mostra so o coracao e o numero, sem a palavra "curtidas". */
        compacto?: boolean;
};

/**
 * Quantas pessoas curtiram o zine.
 *
 * No detalhe e no card do dono ela e informacao de leitura: o coracao fica
 * visivel, mas sem acao, e um segundo alvo clicavel aqui dividiria a intencao.
 * No card de outra pessoa, o proprio `BotaoFavoritar` mostra o numero junto.
 */
export default function Curtidas({ total, className = "", compacto = false }: Props): JSX.Element {
        const numero = numeroDeCurtidas(total);
        const rotulo = numero === null ? "Nenhuma curtida" : `${numero} ${numero === 1 ? "curtida" : "curtidas"}`;

        return (
                <span
                        className={
                                compacto
                                        ? `inline-flex h-9 items-center justify-center gap-1.5 text-xs font-semibold text-[var(--muted)] ${className}`
                                        : `inline-flex items-center gap-1 text-xs text-[var(--muted)] ${className}`
                        }
                        data-testid="curtidas-zine"
                        aria-label={compacto ? rotulo : undefined}
                >
                        <HiHeart
                                aria-hidden
                                className={
                                        compacto
                                                ? "h-5 w-5 text-[var(--accent-warm)]"
                                                : "h-3.5 w-3.5 text-[var(--accent-warm)]"
                                }
                        />
                        {compacto ? numero : textoDeCurtidas(total)}
                </span>
        );
}
