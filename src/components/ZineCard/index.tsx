"use client";

import Link from "next/link";
import type { JSX } from "react";
import BotaoFavoritar from "@/components/BotaoFavoritar";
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
 * nao escreveu abre o zine e favorita. Editar o zine alheio nunca aparece,
 * porque a API tambem nao permite.
 *
 * Para quem so le, o card inteiro abre o zine: um botao "Visualizar" no rodape
 * obrigava a mirar num alvo pequeno quando a intencao ja era o card todo.
 */
export default function ZineCard({ zine, onVisibilidade, onFavoritar, ocupado = false }: Props): JSX.Element {
        const nomeDoAutor = zine.author.name?.trim() || null;
        // O handle vence o nome como texto da tag: e o que o autor escolheu para ser
        // chamado, e o que da um endereco curto. Sem handle, cai para o nome.
        const handle = zine.author.username?.trim() || null;
        const autor = handle ?? nomeDoAutor ?? "Autor sem nome";
        // Handle vence o uuid como endereco. Quem nao escolheu handle continua tendo
        // perfil, entao o uuid segue valendo como link.
        const enderecoDoPerfil = handle
                ? `/Perfil/@${handle}`
                : zine.author.id
                        ? `/Perfil/${zine.author.id}`
                        : null;
        const publico = zine.visibility === "public";
        // O dono nao favorita o proprio zine, entao o canto da capa fica livre.
        const favoritavel = !zine.mine && Boolean(onFavoritar);
        // Quem nao escreveu abre o zine clicando em qualquer ponto do card. O dono
        // nao: ali convivem "Editar" e o seletor, que nao podem dividir area com um
        // link que levaria para a leitura.
        const abrivel = !zine.mine;

        return (
                <article
                        className="relative flex flex-col rounded-2xl border border-zinc-300 dark:border-zinc-700 bg-[var(--surface)] p-5 shadow-md transition hover:shadow-xl"
                        data-testid="zine-card"
                        data-zine-id={zine.id}
                >
                        {abrivel ? (
                                // Camada esticada em vez de um <a> em volta de tudo: o coracao mora dentro
                                // do card, e link dentro de link nao e HTML valido nem navegavel pelo
                                // teclado.
                                <Link
                                        href={`/Library/${zine.id}`}
                                        aria-label={`Ver ${zine.title}`}
                                        className="absolute inset-0 rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--purple-dark)]"
                                        data-testid="card-abrir-zine"
                                />
                        ) : null}

                        {/* `pointer-events-none` so quando ha link: a capa e `relative`, entao
                           ela pinta acima da camada esticada e engoliria o clique. */}
                        <div
                                className={`relative mb-4 flex h-32 items-center justify-center rounded-lg bg-gradient-to-br from-purple-600 to-purple-900 p-4 text-center ${abrivel ? "pointer-events-none" : ""}`}
                        >
                                <h3 className={`line-clamp-3 text-lg font-bold leading-tight text-white ${favoritavel ? "px-12" : ""}`}>
                                        {zine.title}
                                </h3>
                                {favoritavel ? (
                                        // O chip de fundo mantem o contraste do coracao medido contra
                                        // `--surface`; direto sobre o roxo o contorno cinza sumiria. O
                                        // `z-10` o poe acima da camada de clique, senao favoritar abriria
                                        // o zine.
                                        // `pointer-events-auto` devolve o clique ao coracao dentro
                                        // da capa que passou a ignorar o ponteiro.
                                        <span className="pointer-events-auto absolute right-3 top-3 z-10 rounded-full bg-[var(--surface)]">
                                                <BotaoFavoritar
                                                        favoritado={zine.favorited}
                                                        disabled={ocupado}
                                                        onToggle={() => onFavoritar?.(zine)}
                                                />
                                        </span>
                                ) : null}
                        </div>

                        {enderecoDoPerfil ? (
                                // Link irmao da camada do card, nao filho: um <a> dentro do outro
                                // nao e HTML valido. `relative z-10` o poe acima da camada, senao
                                // clicar na tag abriria o zine em vez do perfil.
                                <Link
                                        href={enderecoDoPerfil}
                                        className="relative z-10 mb-2 inline-flex w-fit max-w-full items-center truncate rounded-full border border-zinc-300 bg-zinc-100/70 px-2.5 py-0.5 text-xs font-medium text-[var(--foreground)] transition hover:border-[var(--purple-dark)] hover:text-[var(--purple-dark)] dark:border-zinc-700 dark:bg-zinc-800/60"
                                        data-testid="tag-autor"
                                >
                                        {handle || nomeDoAutor ? `@${autor}` : autor}
                                </Link>
                        ) : (
                                // Sem id do autor (API antiga) a tag continua sendo texto: link
                                // para lugar nenhum e pior do que nenhum link.
                                <span
                                        className="mb-2 inline-flex w-fit max-w-full items-center truncate rounded-full border border-zinc-300 bg-zinc-100/70 px-2.5 py-0.5 text-xs font-medium text-[var(--foreground)] dark:border-zinc-700 dark:bg-zinc-800/60"
                                        data-testid="tag-autor"
                                >
                                        {handle || nomeDoAutor ? `@${autor}` : autor}
                                </span>
                        )}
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

                        {zine.mine ? (
                                <div className="mt-auto flex flex-wrap items-center gap-2">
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
                                </div>
                        ) : null}
                </article>
        );
}
