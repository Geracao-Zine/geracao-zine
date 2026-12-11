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
 * No detalhe e no card do dono ela e informacao de leitura: quem curte e o
 * coracao, e um segundo alvo clicavel aqui dividiria a intencao. No card de
 * outra pessoa, o proprio `BotaoFavoritar` mostra o numero junto do icone.
 */
export default function Curtidas({ total, className = "", compacto = false }: Props): JSX.Element | null {
        const numero = numeroDeCurtidas(total);

        if (compacto && numero === null) {
                return null;
        }

        return (
                <span
                        className={`inline-flex items-center gap-1 text-xs text-[var(--muted)] ${compacto ? "font-semibold" : ""} ${className}`}
                        data-testid="curtidas-zine"
                        aria-label={compacto ? `${numero} ${numero === 1 ? "curtida" : "curtidas"}` : undefined}
                >
                        <HiHeart aria-hidden className="h-3.5 w-3.5 text-[var(--accent-warm)]" />
                        {compacto ? numero : textoDeCurtidas(total)}
                </span>
        );
}
