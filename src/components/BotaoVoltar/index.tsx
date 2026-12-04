"use client";

import { useRouter } from "next/navigation";
import type { JSX } from "react";
import { HiArrowLeft } from "react-icons/hi2";
import Dica from "@/components/Dica";

type Props = {
	/** Para onde voltar quando nao ha historico nesta aba (link direto, aba nova). */
	destino: string;
	/** Texto lido por leitores de tela; o icone sozinho nao diz nada. */
	rotulo: string;
};

/**
 * Seta de voltar, no topo da tela.
 *
 * Volta pelo historico quando ele existe: quem chegou da home espera cair na
 * home, nao na biblioteca. Sem historico (link aberto em aba nova, recarga
 * direta na URL) nao ha para onde voltar, entao vai para `destino` em vez de
 * nao fazer nada.
 */
export default function BotaoVoltar({ destino, rotulo }: Props): JSX.Element {
	const roteador = useRouter();

	const voltar = (): void => {
		// `history.length > 1` sozinho nao basta: aba aberta por link externo ja tem
		// uma entrada (a pagina em branco) e voltar cairia nela. O referrer da mesma
		// origem e o que garante que existe uma tela do site para tras.
		const veioDoSite = document.referrer.startsWith(window.location.origin);

		if (veioDoSite && window.history.length > 1) {
			roteador.back();
			return;
		}

		roteador.push(destino);
	};

        return (
                <Dica rotulo={rotulo}>
                        <button
                                type="button"
                                onClick={voltar}
                                aria-label={rotulo}
                                className="
                                        inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full
                                        border border-zinc-400 text-[var(--foreground)] transition
                                        hover:border-[var(--purple)] hover:text-[var(--purple)]
                                        dark:border-zinc-600 dark:hover:text-[var(--purple)]
                                "
                                data-testid="botao-voltar"
                        >
                                <HiArrowLeft aria-hidden className="h-5 w-5" />
                        </button>
                </Dica>
        );
}
