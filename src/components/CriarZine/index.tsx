"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSyncExternalStore, type JSX } from "react";
import {
        HiOutlineArrowRight,
        HiOutlineBookOpen,
        HiOutlineClock,
        HiOutlinePencilSquare,
} from "react-icons/hi2";
import { parseDraft, STEPS, type ZineDraft } from "@/domain";
import { browserStorage, clearDraft, DRAFT_STORAGE_KEY } from "@/lib/draft-storage";

const CARTAO = "rounded-2xl border border-zinc-300 bg-[var(--surface)] p-6 shadow-sm dark:border-zinc-700";

type SnapshotDoRascunho = { raw: string | null; draft: ZineDraft | null };

let snapshotDoRascunho: SnapshotDoRascunho | null = null;

function lerRascunho(): ZineDraft | null {
        let raw: string | null = null;

        try {
                raw = browserStorage()?.getItem(DRAFT_STORAGE_KEY) ?? null;
        } catch {
                raw = null;
        }

        if (!snapshotDoRascunho || snapshotDoRascunho.raw !== raw) {
                snapshotDoRascunho = { raw, draft: parseDraft(raw) };
        }

        return snapshotDoRascunho.draft;
}

function rascunhoNoServidor(): null {
        return null;
}

function assinarRascunho(aoMudar: () => void): () => void {
        if (typeof window === "undefined") {
                return () => {};
        }

        const ouvinte = (event: StorageEvent): void => {
                if (event.key === null || event.key === DRAFT_STORAGE_KEY) {
                        aoMudar();
                }
        };

        window.addEventListener("storage", ouvinte);
        return () => window.removeEventListener("storage", ouvinte);
}

function tituloDoRascunho(rascunho: ZineDraft): string {
        return rascunho.cover.title.trim() || "Rascunho sem título";
}

function etapaDoRascunho(rascunho: ZineDraft): string {
        return STEPS.find((step) => step.id === rascunho.step)?.label ?? STEPS[0].label;
}

/**
 * Entrada do fluxo de criacao.
 *
 * Os botoes de criar zine levam para ca, nao para o editor: quem acabou de
 * chegar escolhe entre um zine novo e o rascunho que ja existe no navegador.
 * O editor so abre depois dessa escolha.
 */
export default function CriarZine(): JSX.Element {
        const roteador = useRouter();
        const rascunho = useSyncExternalStore(assinarRascunho, lerRascunho, rascunhoNoServidor);

        const comecarDoZero = (): void => {
                if (
                        rascunho &&
                        !window.confirm("Começar um novo zine? O rascunho atual será apagado.")
                ) {
                        return;
                }

                clearDraft(browserStorage());
                roteador.push("/Editor");
        };

        return (
                <main
                        data-testid="tela-create"
                        className="min-h-[var(--altura-conteudo)] bg-[var(--background)] text-[var(--foreground)]"
                >
                        <section className="mx-auto max-w-5xl px-6 py-10 md:py-14">
                                <header className="max-w-2xl">
                                        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
                                                Novo zine
                                        </p>
                                        <h1 className="mt-2 text-3xl font-bold md:text-5xl">
                                                Vamos tirar seu zine do papel?
                                        </h1>
                                        <p className="mt-4 text-base leading-relaxed text-[var(--muted)] md:text-lg">
                                                Escolha como começar. O editor abre na próxima etapa, com o
                                                rascunho ou uma página em branco pronto para receber suas ideias.
                                        </p>
                                </header>

                                <div className="mt-10 grid gap-5 md:grid-cols-2">
                                        <article className={`${CARTAO} flex flex-col`}>
                                                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--purple-dark)] text-white">
                                                        <HiOutlinePencilSquare aria-hidden className="h-5 w-5" />
                                                </span>
                                                <h2 className="mt-4 text-xl font-bold">Começar do zero</h2>
                                                <p className="mt-2 flex-1 text-sm leading-relaxed text-[var(--muted)]">
                                                        Um zine novo, com capa, poesias, revisão e impressão.
                                                        Se houver um rascunho salvo neste navegador, ele será
                                                        substituído.
                                                </p>
                                                <button
                                                        type="button"
                                                        onClick={comecarDoZero}
                                                        data-testid="botao-comecar-zine"
                                                        className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--purple-dark)] px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90"
                                                >
                                                        Começar um novo zine
                                                        <HiOutlineArrowRight aria-hidden className="h-4 w-4" />
                                                </button>
                                        </article>

                                        <article className={`${CARTAO} flex flex-col`}>
                                                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--orange)] text-[var(--on-orange)]">
                                                        <HiOutlineClock aria-hidden className="h-5 w-5" />
                                                </span>

                                                {rascunho ? (
                                                        <>
                                                                <h2 className="mt-4 text-xl font-bold">
                                                                        Continuar rascunho
                                                                </h2>
                                                                <p className="mt-2 text-sm text-[var(--muted)]">
                                                                        {tituloDoRascunho(rascunho)}
                                                                </p>
                                                                <p className="mt-1 flex-1 text-xs font-medium uppercase tracking-wide text-[var(--muted)]">
                                                                        Etapa: {etapaDoRascunho(rascunho)}
                                                                </p>
                                                                <Link
                                                                        href="/Editor"
                                                                        data-testid="botao-continuar-rascunho"
                                                                        className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full border border-[var(--purple-dark)] px-5 py-3 text-sm font-semibold text-[var(--purple-dark)] transition hover:bg-[var(--purple-dark)] hover:text-white dark:border-[var(--accent)] dark:text-[var(--accent)] dark:hover:bg-[var(--accent)] dark:hover:text-[#0D0D0D]"
                                                                >
                                                                        Continuar de onde parei
                                                                        <HiOutlineArrowRight aria-hidden className="h-4 w-4" />
                                                                </Link>
                                                        </>
                                                ) : (
                                                        <>
                                                                <h2 className="mt-4 text-xl font-bold">
                                                                        Sem rascunho salvo
                                                                </h2>
                                                                <p className="mt-2 flex-1 text-sm leading-relaxed text-[var(--muted)]">
                                                                        Quando você começar a editar, o progresso fica
                                                                        guardado neste navegador para continuar depois.
                                                                </p>
                                                                <Link
                                                                        href="/#biblioteca"
                                                                        className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full border border-zinc-400 px-5 py-3 text-sm font-semibold transition-colors hover:border-[var(--purple-dark)] hover:text-[var(--purple-dark)] dark:border-zinc-600"
                                                                >
                                                                        Explorar a biblioteca
                                                                        <HiOutlineBookOpen aria-hidden className="h-4 w-4" />
                                                                </Link>
                                                        </>
                                                )}
                                        </article>
                                </div>

                                <section aria-labelledby="create-como-funciona" className="mt-12">
                                        <h2 id="create-como-funciona" className="text-lg font-bold">
                                                O caminho até o PDF
                                        </h2>
                                        <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                                                {STEPS.map((step, index) => (
                                                        <li
                                                                key={step.id}
                                                                className="rounded-xl border border-zinc-200 bg-[var(--surface)] p-4 dark:border-zinc-800"
                                                        >
                                                                <span className="text-xs font-semibold text-[var(--accent)]">
                                                                        Etapa {index + 1}
                                                                </span>
                                                                <p className="mt-1 font-semibold">{step.label}</p>
                                                                <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">
                                                                        {step.description}
                                                                </p>
                                                        </li>
                                                ))}
                                        </ol>
                                </section>
                        </section>
                </main>
        );
}
