"use client";

import type { JSX } from "react";
import { HiUserMinus, HiUserPlus } from "react-icons/hi2";

type Props = {
        seguindo: boolean;
        onToggle: () => void;
        disabled?: boolean;
        carregando?: boolean;
};

/**
 * Acao de seguir/deixar de seguir.
 *
 * `aria-pressed` anuncia o estado e o rotulo diz a acao inversa, como no botao
 * de favoritar: quem usa leitor de tela nao depende do texto "Seguindo" para
 * saber que o clique desfaz.
 */
export default function BotaoSeguir({
        seguindo,
        onToggle,
        disabled = false,
        carregando = false,
}: Props): JSX.Element {
        const Icone = seguindo ? HiUserMinus : HiUserPlus;

        return (
                <button
                        type="button"
                        onClick={onToggle}
                        disabled={disabled || carregando}
                        aria-pressed={seguindo}
                        aria-label={seguindo ? "Deixar de seguir" : "Seguir"}
                        aria-busy={carregando}
                        className={`
                                inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold transition
                                disabled:opacity-50
                                ${seguindo
                                        ? "border border-zinc-400 text-[var(--muted)] hover:border-red-400 hover:text-red-500 dark:border-zinc-600"
                                        : "bg-[var(--purple-dark)] text-white hover:opacity-90"}`}
                        data-testid="botao-seguir"
                >
                        <Icone aria-hidden className="h-4 w-4" />
                        {carregando ? "Salvando…" : seguindo ? "Seguindo" : "Seguir"}
                </button>
        );
}
