"use client";

import Link from "next/link";
import type { JSX } from "react";
import type { ZineDaConta } from "@/lib/zines/client";

type Props = {
        zine: ZineDaConta;
        /** Mostra o seletor de visibilidade; so o dono recebe. */
        onVisibilidade?: (zine: ZineDaConta, visibility: "private" | "public") => void;
        onFavoritar?: (zine: ZineDaConta) => void;
        /** Desabilita as acoes enquanto uma requisicao daquele card esta em voo. */
        ocupado?: boolean;
};

function dataCurta(iso: string): string {
        if (!iso) {
                return "";
        }

        const data = new Date(iso);

        return Number.isNaN(data.getTime()) ? "" : data.toLocaleDateString("pt-BR");
}

/**
 * Um zine na listagem.
 *
 * As acoes mudam com o papel: quem escreveu edita e decide se divulga; quem
 * nao escreveu le e favorita. Editar o zine alheio nunca aparece, porque a API
 * tambem nao permite.
 */
export default function ZineCard({ zine, onVisibilidade, onFavoritar, ocupado = false }: Props): JSX.Element {
        const autor = zine.author.name ?? "Autor sem nome";
        const publico = zine.visibility === "public";

        return (
                <article
                        className="flex flex-col rounded-2xl border border-zinc-300 dark:border-zinc-700 bg-[var(--surface)] p-5 shadow-md transition hover:shadow-xl"
                        data-testid="zine-card"
                        data-zine-id={zine.id}
                >
                        <div className="mb-4 flex h-32 items-center justify-center rounded-lg bg-gradient-to-br from-purple-600 to-purple-900 p-4 text-center">
                                <h3 className="line-clamp-3 text-lg font-bold leading-tight text-white">{zine.title}</h3>
                        </div>

                        <p className="text-sm text-[var(--muted)]">{autor}</p>
                        <p className="mb-4 text-xs text-[var(--muted)]">
                                {zine.mine ? "Seu zine" : "Zine da comunidade"}
                                {dataCurta(zine.updatedAt) ? ` · ${dataCurta(zine.updatedAt)}` : ""}
                        </p>

                        {zine.mine ? (
                                <span
                                        className={
                                                publico
                                                        ? "mb-4 inline-flex w-fit items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700"
                                                        : "mb-4 inline-flex w-fit items-center gap-1 rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-[var(--muted)]"
                                        }
                                        data-testid="selo-visibilidade"
                                >
                                        {publico ? "Divulgado" : "Privado"}
                                </span>
                        ) : null}

                        <div className="mt-auto flex flex-wrap items-center gap-2">
                                {zine.mine ? (
                                        <>
                                                <Link
                                                        href={`/Editor?zine=${zine.id}`}
                                                        className="rounded-md bg-[var(--purple-dark)] px-3 py-1.5 text-sm font-medium text-white"
                                                >
                                                        Editar
                                                </Link>

                                                {onVisibilidade ? (
                                                        <label className="flex items-center gap-2 text-sm text-[var(--foreground)]">
                                                                <span className="sr-only">
                                                                        Visibilidade de {zine.title}
                                                                </span>
                                                                <select
                                                                        value={zine.visibility}
                                                                        disabled={ocupado}
                                                                        onChange={(evento) =>
                                                                                onVisibilidade(
                                                                                        zine,
                                                                                        evento.target.value === "public"
                                                                                                ? "public"
                                                                                                : "private"
                                                                                )
                                                                        }
                                                                        className="rounded-md border border-zinc-400 dark:border-zinc-600 bg-[var(--surface)] px-2 py-1.5 text-sm disabled:opacity-50"
                                                                        data-testid="seletor-visibilidade"
                                                                >
                                                                        <option value="private">Privado</option>
                                                                        <option value="public">Publico</option>
                                                                </select>
                                                        </label>
                                                ) : null}
                                        </>
                                ) : (
                                        <>
                                                <Link
                                                        href={`/Library/${zine.id}`}
                                                        className="rounded-md border border-zinc-400 dark:border-zinc-600 px-3 py-1.5 text-sm font-medium text-[var(--foreground)]"
                                                >
                                                        Visualizar
                                                </Link>

                                                {onFavoritar ? (
                                                        <button
                                                                type="button"
                                                                disabled={ocupado}
                                                                aria-pressed={zine.favorited}
                                                                onClick={() => onFavoritar(zine)}
                                                                className={
                                                                        zine.favorited
                                                                                ? "rounded-md bg-[var(--orange)] px-3 py-1.5 text-sm font-medium text-[var(--on-orange)] disabled:opacity-50"
                                                                                : "rounded-md border border-zinc-400 dark:border-zinc-600 px-3 py-1.5 text-sm font-medium text-[var(--foreground)] disabled:opacity-50"
                                                                }
                                                                data-testid="botao-favoritar"
                                                        >
                                                                {zine.favorited ? "Favoritado" : "Favoritar"}
                                                        </button>
                                                ) : null}
                                        </>
                                )}
                        </div>
                </article>
        );
}
