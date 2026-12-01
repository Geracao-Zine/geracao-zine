"use client";

import type { JSX } from "react";
import { useEffect, useRef, useState } from "react";
import { HiOutlineExclamationTriangle } from "react-icons/hi2";

export type AcaoDaConta = "inativar" | "excluir";

type Props = {
        aberto: boolean;
        tipo: AcaoDaConta;
        ocupado?: boolean;
        erro?: string | null;
        onCancelar: () => void;
        onConfirmar: () => void;
};

const PALAVRA_DE_EXCLUSAO = "EXCLUIR";

const CONTEUDO: Record<
        AcaoDaConta,
        { titulo: string; descricao: string; botao: string; ocupado: string }
> = {
        inativar: {
                titulo: "Inativar conta?",
                descricao:
                        "Seu perfil e seus zines públicos somem da plataforma, mas os dados continuam guardados. Você pode reativar a conta entrando novamente com o Google.",
                botao: "Inativar conta",
                ocupado: "Inativando…",
        },
        excluir: {
                titulo: "Excluir conta?",
                descricao:
                        "Esta ação é permanente. A conta e todos os zines serão desativados e somem da plataforma. Os dados ficam guardados apenas para auditoria, e você não poderá entrar novamente.",
                botao: "Excluir conta",
                ocupado: "Excluindo…",
        },
};

/**
 * Confirmacao das acoes destrutivas da conta.
 *
 * Excluir exige digitar a palavra: o botao so libera com a confirmacao exata,
 * porque o clique por engano nao tem desfazer.
 */
export default function ModalConfirmacaoConta({
        aberto,
        tipo,
        ocupado = false,
        erro = null,
        onCancelar,
        onConfirmar,
}: Props): JSX.Element {
        const dialogo = useRef<HTMLDialogElement>(null);
        const [confirmacao, setConfirmacao] = useState("");
        const excluir = tipo === "excluir";
        const dados = CONTEUDO[tipo];
        const podeConfirmar = !ocupado && (!excluir || confirmacao.trim() === PALAVRA_DE_EXCLUSAO);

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
                        aria-labelledby="confirmar-conta-titulo"
                        aria-describedby="confirmar-conta-descricao"
                        aria-busy={ocupado || undefined}
                        onClose={() => setConfirmacao("")}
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
                                <div className="flex items-start gap-3">
                                        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--orange)]/10 text-[var(--orange)]">
                                                <HiOutlineExclamationTriangle aria-hidden className="h-5 w-5" />
                                        </span>
                                        <div className="min-w-0">
                                                <h2 id="confirmar-conta-titulo" className="text-lg font-semibold">
                                                        {dados.titulo}
                                                </h2>
                                                <p
                                                        id="confirmar-conta-descricao"
                                                        className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400"
                                                >
                                                        {dados.descricao}
                                                </p>
                                        </div>
                                </div>

                                {excluir ? (
                                        <div className="mt-5">
                                                <label
                                                        htmlFor="confirmar-exclusao"
                                                        className="text-sm font-medium text-[var(--foreground)]"
                                                >
                                                        Digite <strong>{PALAVRA_DE_EXCLUSAO}</strong> para confirmar
                                                </label>
                                                <input
                                                        id="confirmar-exclusao"
                                                        value={confirmacao}
                                                        onChange={(event) => setConfirmacao(event.target.value)}
                                                        autoFocus
                                                        autoComplete="off"
                                                        spellCheck={false}
                                                        disabled={ocupado}
                                                        className="mt-2 w-full rounded-xl border border-zinc-300 bg-transparent px-3 py-2 text-sm outline-none transition-colors focus:border-[var(--purple)] disabled:opacity-60 dark:border-zinc-700"
                                                />
                                        </div>
                                ) : null}

                                {erro ? (
                                        <p role="alert" className="mt-4 text-sm text-red-600 dark:text-red-400">
                                                {erro}
                                        </p>
                                ) : null}

                                <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                                        <button
                                                type="button"
                                                autoFocus={!excluir}
                                                onClick={onCancelar}
                                                disabled={ocupado}
                                                className="rounded-full border border-zinc-300 px-4 py-2 text-sm font-semibold transition-colors hover:border-[var(--purple)] disabled:cursor-not-allowed disabled:opacity-60 dark:border-zinc-700"
                                        >
                                                Cancelar
                                        </button>
                                        <button
                                                type="button"
                                                onClick={onConfirmar}
                                                disabled={!podeConfirmar}
                                                className={`
                                                        rounded-full px-4 py-2 text-sm font-semibold text-white transition-opacity
                                                        hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50
                                                        ${excluir ? "bg-[var(--orange)]" : "bg-[var(--accent-solid)]"}
                                                `}
                                        >
                                                {ocupado ? dados.ocupado : dados.botao}
                                        </button>
                                </div>
                        </div>
                </dialog>
        );
}
