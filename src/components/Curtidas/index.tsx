"use client";

import type { JSX } from "react";
import { HiHeart } from "react-icons/hi2";
import { textoDeCurtidas } from "@/lib/zines/curtidas";

type Props = {
        /** Quantas contas favoritaram o zine. */
        total: number;
        className?: string;
};

/**
 * Quantas pessoas curtiram o zine.
 *
 * A contagem e informacao de leitura, nao um botao: quem curte e o coracao ao
 * lado, e um segundo alvo clicavel aqui dividiria a intencao. O coracao cheio
 * so marca o texto; o estado de quem esta vendo continua no `BotaoFavoritar`.
 */
export default function Curtidas({ total, className = "" }: Props): JSX.Element {
        return (
                <span
                        className={`inline-flex items-center gap-1 text-xs text-[var(--muted)] ${className}`}
                        data-testid="curtidas-zine"
                >
                        <HiHeart aria-hidden className="h-3.5 w-3.5 text-[var(--accent-warm)]" />
                        {textoDeCurtidas(total)}
                </span>
        );
}
