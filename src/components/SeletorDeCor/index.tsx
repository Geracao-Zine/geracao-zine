"use client";

import type { JSX } from "react";
import { PAGE_BACKGROUND_PRESETS, isDarkPageBackground } from "@/domain";
import Dica from "@/components/Dica";

type Props = {
        id: string;
        value: string;
        onChange: (color: string) => void;
        /** Remove a cor propria e volta a herdar a cor do zine. */
        onClear?: () => void;
        clearLabel?: string;
        description?: string;
};

/**
 * Seletor de cor de fundo.
 *
 * O campo nativo abre o disco de cores do sistema; as amostras ao lado sao
 * atalhos para tons de papel que imprimem bem. O valor viaja sempre em
 * hexadecimal `#rrggbb`, o mesmo formato guardado no rascunho.
 */
export default function SeletorDeCor({
        id,
        value,
        onChange,
        onClear,
        clearLabel = "Usar a cor do zine",
        description,
}: Props): JSX.Element {
        const atual = value.toLowerCase();

        return (
                <div className="space-y-3">
                        <div className="flex flex-wrap items-center gap-3">
                                <input
                                        id={id}
                                        type="color"
                                        value={atual}
                                        onChange={(event) => onChange(event.target.value)}
                                        className="h-10 w-14 cursor-pointer rounded-lg border border-zinc-400 bg-transparent p-1 dark:border-zinc-600"
                                />
                                <span className="font-mono text-xs uppercase text-[var(--muted)]">
                                        {atual}
                                </span>
                                {onClear ? (
                                        <button
                                                type="button"
                                                onClick={onClear}
                                                className="text-xs font-semibold text-[var(--accent)] underline cursor-pointer"
                                        >
                                                {clearLabel}
                                        </button>
                                ) : null}
                        </div>

                        <div className="flex flex-wrap gap-2" role="group" aria-label="Cores sugeridas">
                                {PAGE_BACKGROUND_PRESETS.map((preset) => (
                                        <Dica key={preset.color} rotulo={preset.label}>
	                                        <button
	                                                type="button"
	                                                onClick={() => onChange(preset.color)}
	                                                aria-label={`Usar ${preset.label.toLowerCase()}`}
	                                                aria-pressed={atual === preset.color}
	                                                className={`h-8 w-8 cursor-pointer rounded-full border-2 transition ${
	                                                        atual === preset.color
	                                                                ? "border-[var(--purple-dark)] ring-2 ring-[var(--purple-dark)] ring-offset-2 ring-offset-white dark:ring-offset-zinc-900"
	                                                                : "border-zinc-400 hover:border-[var(--purple)] dark:border-zinc-600"
	                                                }`}
	                                                style={{ backgroundColor: preset.color }}
	                                        />
                                        </Dica>
                                ))}
                        </div>

                        {isDarkPageBackground(atual) ? (
                                <p
                                        role="status"
                                        className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200"
                                >
                                        Fundo escuro: o texto preto do zine pode ficar difícil de ler na
                                        impressão.
                                </p>
                        ) : null}

                        {description ? (
                                <p className="text-xs leading-relaxed text-[var(--muted)]">{description}</p>
                        ) : null}
                </div>
        );
}
