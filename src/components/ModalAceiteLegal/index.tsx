"use client";

import { useEffect, useRef, useState, type JSX } from "react";
import { useRouter } from "next/navigation";
import DocumentoLegal from "@/components/DocumentoLegal";
import { LEGAL_UPDATED_AT } from "@/lib/legal";
import { PRIVACIDADE_HTML, TERMOS_HTML } from "@/lib/legal/docs";

type Aba = "termos" | "privacidade";

type Props = {
        onAceitar: () => Promise<string | null>;
        onRecusar: () => Promise<void>;
};

/**
 * Bloqueio pos-login.
 *
 * O dialogo nao fecha por Esc, clique no fundo ou botao de fechar: enquanto o
 * aceite estiver pendente, a unica saida e aceitar ou encerrar a sessao. A
 * mesma regra existe no servidor, para que a API nao dependa desta tela.
 */
export default function ModalAceiteLegal({ onAceitar, onRecusar }: Props): JSX.Element {
        const router = useRouter();
        const dialogo = useRef<HTMLDialogElement>(null);
        const [aba, setAba] = useState<Aba>("termos");
        const [acao, setAcao] = useState<"aceitar" | "recusar" | null>(null);
        const [erro, setErro] = useState<string | null>(null);
        const ocupado = acao !== null;

        useEffect(() => {
                const elemento = dialogo.current;

                if (elemento && !elemento.open) {
                        elemento.showModal();
                }
        }, []);

        const aceitar = async (): Promise<void> => {
                setAcao("aceitar");
                setErro(null);

                const motivo = await onAceitar();

                if (motivo) {
                        setErro(motivo);
                        setAcao(null);
                }
        };

        const recusar = async (): Promise<void> => {
                setAcao("recusar");
                await onRecusar();
                router.replace("/");
                router.refresh();
        };

        return (
                <dialog
                        ref={dialogo}
                        aria-labelledby="aceite-legal-titulo"
                        aria-describedby="aceite-legal-descricao"
                        aria-busy={ocupado || undefined}
                        onCancel={(event) => {
                                event.preventDefault();
                        }}
                        className="m-auto w-[calc(100%-2rem)] max-w-4xl rounded-2xl border border-zinc-300 bg-[var(--background)] p-0 text-[var(--foreground)] shadow-2xl backdrop:bg-black/70 dark:border-zinc-700"
                >
                        <div className="flex max-h-[90vh] flex-col p-5 sm:p-7">
                                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                                        <div>
                                                <h2 id="aceite-legal-titulo" className="text-xl font-semibold sm:text-2xl">
                                                        Antes de continuar
                                                </h2>
                                                <p
                                                        id="aceite-legal-descricao"
                                                        className="mt-1 max-w-2xl text-sm text-zinc-600 dark:text-zinc-400"
                                                >
                                                        Para usar o Geração Zine, leia e aceite os Termos de Uso e a
                                                        Política de Privacidade. Se recusar, sua sessão será encerrada
                                                        agora.
                                                </p>
                                        </div>
                                        <span className="shrink-0 text-xs text-zinc-500 dark:text-zinc-400">
                                                Versão 0.1 · {LEGAL_UPDATED_AT}
                                        </span>
                                </div>

                                <div
                                        role="group"
                                        aria-label="Documentos legais"
                                        className="mt-5 flex gap-1 rounded-full border border-zinc-300 p-1 dark:border-zinc-700"
                                >
                                        <button
                                                type="button"
                                                aria-pressed={aba === "termos"}
                                                onClick={() => setAba("termos")}
                                                className={`flex-1 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                                                        aba === "termos"
                                                                ? "bg-[var(--purple-dark)] text-white"
                                                                : "text-[var(--muted)] hover:text-[var(--foreground)]"
                                                }`}
                                        >
                                                Termos de Uso
                                        </button>
                                        <button
                                                type="button"
                                                aria-pressed={aba === "privacidade"}
                                                onClick={() => setAba("privacidade")}
                                                className={`flex-1 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                                                        aba === "privacidade"
                                                                ? "bg-[var(--purple-dark)] text-white"
                                                                : "text-[var(--muted)] hover:text-[var(--foreground)]"
                                                }`}
                                        >
                                                Política de Privacidade
                                        </button>
                                </div>

                                <div className="mt-3 flex items-center justify-between gap-3 text-xs">
                                        <span className="text-zinc-500 dark:text-zinc-400">
                                                Você pode abrir o documento completo em outra aba.
                                        </span>
                                        <a
                                                href={aba === "termos" ? "/termos" : "/privacidade"}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="font-semibold text-[var(--accent)] underline-offset-2 hover:underline"
                                        >
                                                Abrir {aba === "termos" ? "Termos" : "Política"}
                                        </a>
                                </div>

                                <div
                                        aria-live="polite"
                                        className="mt-3 min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-xl border border-zinc-300 bg-[var(--surface)] p-4 sm:p-6 dark:border-zinc-700"
                                >
                                        <DocumentoLegal html={aba === "termos" ? TERMOS_HTML : PRIVACIDADE_HTML} />
                                </div>

                                {erro && (
                                        <p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">
                                                {erro}
                                        </p>
                                )}

                                <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
                                        <button
                                                type="button"
                                                onClick={() => {
                                                        void recusar();
                                                }}
                                                disabled={ocupado}
                                                className="rounded-full border border-zinc-400 px-4 py-2 text-sm font-semibold transition-colors hover:border-[var(--orange)] hover:text-[var(--accent-warm)] disabled:cursor-not-allowed disabled:opacity-60 dark:border-zinc-600"
                                        >
                                                {acao === "recusar" ? "Saindo…" : "Recusar e sair"}
                                        </button>
                                        <button
                                                type="button"
                                                onClick={() => {
                                                        void aceitar();
                                                }}
                                                disabled={ocupado}
                                                className="rounded-full bg-[var(--purple-dark)] px-5 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                                        >
                                                {acao === "aceitar" ? "Registrando…" : "Li e aceito os dois documentos"}
                                        </button>
                                </div>
                        </div>
                </dialog>
        );
}
