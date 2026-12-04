"use client";

import type { JSX, ReactNode } from "react";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { HiOutlineExclamationTriangle } from "react-icons/hi2";

export type OpcoesDeConfirmacao = {
        titulo: string;
        descricao?: ReactNode;
        /** Texto do botao que confirma. Use um verbo, nao "OK". */
        confirmar?: string;
        cancelar?: string;
        /** Pinta o botao de confirmar como destrutivo. */
        perigoso?: boolean;
};

type Pedido = OpcoesDeConfirmacao & { resolver: (confirmado: boolean) => void };

type Contexto = (opcoes: OpcoesDeConfirmacao) => Promise<boolean>;

const ConfirmarContexto = createContext<Contexto | null>(null);

/**
 * Confirmacao por promise, no lugar de `window.confirm`.
 *
 * A chamada para o fluxo no `await` e devolve `true`/`false`, entao o ponto de
 * uso continua sendo uma condicional simples. Usa `<dialog>` nativo para herdar
 * foco preso, fundo inerte e Esc, como as outras confirmacoes do projeto.
 *
 * Uma confirmacao por vez: um pedido novo fecha o anterior como recusado, para
 * que duas telas nunca empilhem dialogos.
 */
export function ProvedorDeConfirmacao({ children }: { children: ReactNode }): JSX.Element {
        const dialogo = useRef<HTMLDialogElement>(null);
        const [pedido, setPedido] = useState<Pedido | null>(null);

        const confirmar = useCallback<Contexto>((opcoes) => {
                return new Promise<boolean>((resolver) => {
                        setPedido((anterior) => {
                                anterior?.resolver(false);

                                return { ...opcoes, resolver };
                        });
                });
        }, []);

        useEffect(() => {
                const elemento = dialogo.current;

                if (!elemento) {
                        return;
                }

                if (pedido && !elemento.open) {
                        elemento.showModal();
                } else if (!pedido && elemento.open) {
                        elemento.close();
                }
        }, [pedido]);

        const responder = (confirmado: boolean): void => {
                pedido?.resolver(confirmado);
                setPedido(null);
        };

        return (
                <ConfirmarContexto.Provider value={confirmar}>
                        {children}
                        <dialog
                                ref={dialogo}
                                aria-labelledby="confirmar-titulo"
                                aria-describedby={pedido?.descricao ? "confirmar-descricao" : undefined}
                                onCancel={(event) => {
                                        event.preventDefault();
                                        responder(false);
                                }}
                                onClick={(event) => {
                                        if (event.target === dialogo.current) {
                                                responder(false);
                                        }
                                }}
                                className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-zinc-300 bg-[var(--background)] p-0 text-[var(--foreground)] shadow-2xl backdrop:bg-black/60 dark:border-zinc-700"
                        >
                                {pedido ? (
                                        <div className="p-6">
                                                <div className="flex items-start gap-3">
                                                        {pedido.perigoso ? (
                                                                <HiOutlineExclamationTriangle
                                                                        aria-hidden
                                                                        className="mt-0.5 h-6 w-6 shrink-0 text-[var(--orange)]"
                                                                />
                                                        ) : null}
                                                        <div className="min-w-0">
                                                                <h2 id="confirmar-titulo" className="text-lg font-semibold">
                                                                        {pedido.titulo}
                                                                </h2>
                                                                {pedido.descricao ? (
                                                                        <div
                                                                                id="confirmar-descricao"
                                                                                className="mt-2 text-sm text-zinc-600 dark:text-zinc-400"
                                                                        >
                                                                                {pedido.descricao}
                                                                        </div>
                                                                ) : null}
                                                        </div>
                                                </div>
                                                <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                                                        <button
                                                                type="button"
                                                                autoFocus
                                                                onClick={() => responder(false)}
                                                                className="rounded-full border border-zinc-300 px-4 py-2 text-sm font-semibold transition-colors hover:border-[var(--purple)] dark:border-zinc-700"
                                                        >
                                                                {pedido.cancelar ?? "Cancelar"}
                                                        </button>
                                                        <button
                                                                type="button"
                                                                onClick={() => responder(true)}
                                                                className={`rounded-full px-4 py-2 text-sm font-semibold transition-opacity hover:opacity-90 ${
                                                                        pedido.perigoso
                                                                                ? "bg-[var(--orange)] text-[var(--on-orange)]"
                                                                                : "bg-[var(--purple-dark)] text-white"
                                                                }`}
                                                        >
                                                                {pedido.confirmar ?? "Confirmar"}
                                                        </button>
                                                </div>
                                        </div>
                                ) : null}
                        </dialog>
                </ConfirmarContexto.Provider>
        );
}

export function useConfirmar(): Contexto {
        const contexto = useContext(ConfirmarContexto);

        if (!contexto) {
                throw new Error("useConfirmar precisa estar dentro de ProvedorDeConfirmacao");
        }

        return contexto;
}
