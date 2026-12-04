"use client";

import type { JSX, ReactNode } from "react";
import * as Tooltip from "@radix-ui/react-tooltip";

type Props = {
        /** Texto da dica. Vazio desliga o tooltip e devolve o conteudo cru. */
        rotulo: string;
        children: ReactNode;
        lado?: "top" | "right" | "bottom" | "left";
};

/**
 * Dica estilizada no lugar do `title` nativo.
 *
 * O `title` do navegador demora, nao segue o tema e nao aparece no toque. Este
 * usa o Radix para posicionar e para o `aria-describedby` correto, e estiliza
 * com os tokens da marca. Sem rotulo o componente nao monta nada, o que evita
 * um tooltip vazio em botao sem explicacao.
 */
export default function Dica({ rotulo, children, lado = "top" }: Props): JSX.Element {
        if (!rotulo) {
                return <>{children}</>;
        }

        return (
                <Tooltip.Root>
                        <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
                        <Tooltip.Portal>
                                <Tooltip.Content
                                        side={lado}
                                        sideOffset={6}
                                        className="z-50 max-w-xs rounded-lg bg-[var(--foreground)] px-2.5 py-1.5 text-xs font-medium text-[var(--background)] shadow-lg data-[state=delayed-open]:animate-in data-[state=closed]:animate-out"
                                >
                                        {rotulo}
                                        <Tooltip.Arrow className="fill-[var(--foreground)]" />
                                </Tooltip.Content>
                        </Tooltip.Portal>
                </Tooltip.Root>
        );
}

/** Uma espera compartilhada: passar de um botao para o outro nao repete o atraso. */
export function ProvedorDeDicas({ children }: { children: ReactNode }): JSX.Element {
        return (
                <Tooltip.Provider delayDuration={300} skipDelayDuration={150}>
                        {children}
                </Tooltip.Provider>
        );
}
