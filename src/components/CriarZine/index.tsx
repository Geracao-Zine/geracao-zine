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
import { useConfirmar } from "@/components/Confirmar";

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
        const confirmar = useConfirmar();

        const comecarDoZero = async (): Promise<void> => {
                if (rascunho) {
                        const confirmado = await confirmar({
                                titulo: "Começar um novo zine?",
                                descricao: "O rascunho atual será apagado.",
                                confirmar: "Começar um novo",
                                perigoso: true,
                        });

                        if (!confirmado) {
                                return;
                        }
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
                                                        onClick={() => {
                                                            void comecarDoZero();
                                                        }}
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

                                <section aria-labelledby="create-como-funciona" className="mt-14">
                                        <div className="max-w-2xl">
                                                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
                                                        O percurso
                                                </p>
                                                <h2
                                                        id="create-como-funciona"
                                                        className="mt-2 text-2xl font-bold md:text-3xl"
                                                >
                                                        O caminho até o PDF
                                                </h2>
                                                <p className="mt-3 text-sm leading-relaxed text-[var(--muted)] md:text-base">
                                                        Quatro etapas em sequência, da capa à dobra. A trilha mostra
                                                        o que vem em cada parada até o zine ficar pronto para imprimir.
                                                </p>
                                        </div>

                                        <div
                                                className="relative mt-12 md:mt-16"
                                                data-testid="trilha-etapas"
                                        >
                                                <svg
                                                        aria-hidden
                                                        className="pointer-events-none absolute inset-0 hidden h-full w-full md:block"
                                                        viewBox="0 0 1000 496"
                                                        preserveAspectRatio="none"
                                                >
                                                        <path
                                                                d="M 125 208 L 375 288 L 625 208 L 875 288"
                                                                fill="none"
                                                                stroke="var(--purple)"
                                                                strokeWidth="2"
                                                                strokeDasharray="2 12"
                                                                strokeLinecap="round"
                                                                vectorEffect="non-scaling-stroke"
                                                        />
                                                </svg>
                                                <div
                                                        aria-hidden
                                                        className="absolute bottom-6 left-5 top-6 w-px border-l border-dashed border-[var(--purple)]/50 md:hidden"
                                                />
                                                <ol className="relative z-10 space-y-5 md:grid md:grid-cols-4 md:grid-rows-[13rem_5rem_13rem] md:space-y-0">
                                                        {STEPS.map((step, index) => {
                                                                const abaixo = index % 2 === 1;
                                                                const noDesktop = abaixo
                                                                        ? "md:top-[-1.25rem] md:bottom-auto"
                                                                        : "md:top-auto md:bottom-[-1.25rem]";

                                                                return (
                                                                        <li
                                                                                key={step.id}
                                                                                className="relative pl-12 md:px-2.5 md:pl-0"
                                                                                style={{
                                                                                        gridColumnStart: index + 1,
                                                                                        gridRowStart: abaixo ? 3 : 1,
                                                                                }}
                                                                        >
                                                                                <article className="flex h-full flex-col rounded-2xl border border-zinc-300 bg-[var(--surface)] p-5 shadow-sm dark:border-zinc-700">
                                                                                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">
                                                                                                Etapa {index + 1}
                                                                                        </p>
                                                                                        <p className="mt-2 font-semibold leading-snug">
                                                                                                {step.label}
                                                                                        </p>
                                                                                        <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                                                                                                {step.description}
                                                                                        </p>
                                                                                </article>
                                                                                <span
                                                                                        aria-hidden
                                                                                        className={`absolute left-0 top-5 z-20 flex h-10 w-10 items-center justify-center rounded-full border-4 border-[var(--background)] bg-[var(--purple-dark)] text-xs font-bold text-white md:left-1/2 md:-translate-x-1/2 ${noDesktop}`}
                                                                                >
                                                                                        {index + 1}
                                                                                </span>
                                                                        </li>
                                                                );
                                                        })}
                                                </ol>
                                        </div>
                                </section>
                        </section>
                </main>
        );
}
