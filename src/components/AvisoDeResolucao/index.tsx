"use client";

import type { JSX } from "react";
import type { PrintResolution } from "@/lib/print-resolution";

type Props = {
        resolution: PrintResolution | null;
};

/**
 * Aviso de imagem que vai sair borrada na impressao.
 *
 * O numero e o dpi efetivo no tamanho impresso, nao a resolucao do arquivo: uma
 * foto grande pode ter poucos dpi se for muito ampliada, e uma foto pequena pode
 * bastar se couber no painel sem esticar.
 */
export default function AvisoDeResolucao({ resolution }: Props): JSX.Element | null {
        if (!resolution?.abaixoDoAlvo) {
                return null;
        }

        const dpi = Math.floor(resolution.dpi);

        return (
                <p
                        role="status"
                        data-testid="aviso-resolucao"
                        className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200"
                >
                        <strong className="font-semibold">Resolução baixa:</strong> esta imagem fica com{" "}
                        {dpi} dpi na impressão. Abaixo de 300 dpi, ela pode sair borrada.
                </p>
        );
}
