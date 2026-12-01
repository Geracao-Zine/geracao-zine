"use client";

import type { JSX } from "react";
import { useEffect, useRef } from "react";

type Props = {
        aberto: boolean;
        ocupado?: boolean;
        onCancelar: () => void;
        onConfirmar: () => void;
};

/**
 * Confirmacao antes de sair da conta.
 *
 * Usa `<dialog>` nativo para ganhar foco preso, fundo inerte e fechamento com
 * Esc sem reimplementar essas regras de acessibilidade.
 */
export default function ModalSair({
        aberto,
        ocupado = false,
        onCancelar,
        onConfirmar,
}: Props): JSX.Element {
        const dialogo = useRef<HTMLDialogElement>(null);

        useEffect(() => {
                const elemento = dialogo.current;

                if (!elemento) {
                        return;
                }

                if (aberto && !elemento.open) {
                        elemento.showModal();
                } else if (!aberto && elemento.open) {
                        elemento.close();
                }
        }, [aberto]);

        return (
                <dialog
                        ref={dialogo}
                        aria-labelledby="confirmar-saida-titulo"
                        aria-describedby="confirmar-saida-descricao"
                        aria-busy={ocupado || undefined}
                        onCancel={(event) => {
                                event.preventDefault();

                                if (!ocupado) {
                                        onCancelar();
                                }
                        }}
                        onClick={(event) => {
                                if (event.target === dialogo.current && !ocupado) {
                                        onCancelar();
                                }
                        }}
                        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-zinc-300 bg-[var(--background)] p-0 text-[var(--foreground)] shadow-2xl backdrop:bg-black/60 dark:border-zinc-700"
                >
                        <div className="p-6">
                                <h2 id="confirmar-saida-titulo" className="text-lg font-semibold">
                                        Sair da conta?
                                </h2>
                                <p
                                        id="confirmar-saida-descricao"
                                        className="mt-2 text-sm text-zinc-600 dark:text-zinc-400"
                                >
                                        Você vai desconectar este navegador da sua conta. Seus zines
                                        continuam salvos; para acessá-los de novo, entre com o Google.
                                </p>
                                <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                                        <button
                                                type="button"
                                                autoFocus
                                                onClick={onCancelar}
                                                disabled={ocupado}
                                                className="rounded-full border border-zinc-300 px-4 py-2 text-sm font-semibold transition-colors hover:border-[var(--purple)] disabled:cursor-not-allowed disabled:opacity-60 dark:border-zinc-700"
                                        >
                                                Cancelar
                                        </button>
                                        <button
                                                type="button"
                                                onClick={onConfirmar}
                                                disabled={ocupado}
                                                className="rounded-full bg-[var(--orange)] px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                                        >
                                                {ocupado ? "Saindo…" : "Confirmar saída"}
                                        </button>
                                </div>
                        </div>
                </dialog>
        );
}
