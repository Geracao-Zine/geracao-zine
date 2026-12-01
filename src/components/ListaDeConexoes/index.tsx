"use client";

import Link from "next/link";
import {
        useCallback,
        useEffect,
        useRef,
        useState,
        type JSX,
        type KeyboardEvent,
} from "react";
import { GrClose } from "react-icons/gr";
import { listarConexoes, type ConexaoDoAutor, type TipoConexao } from "@/lib/zines/client";

type Props = {
        autorId: string;
        autorNome: string;
        tipoInicial: TipoConexao;
        followersCount: number;
        followingCount: number;
        onFechar: () => void;
};

type Estado =
        | { fase: "carregando"; tipo: TipoConexao }
        | { fase: "erro"; tipo: TipoConexao; motivo: string }
        | { fase: "pronto"; tipo: TipoConexao; conexoes: ConexaoDoAutor[] };

function nomeDe(conexao: ConexaoDoAutor): string {
        return conexao.name?.trim() || "Autor sem nome";
}

function textoDeArtes(total: number): string {
        if (total === 0) {
                return "Nenhuma arte publicada";
        }

        return total === 1 ? "1 arte publicada" : `${total} artes publicadas`;
}

/**
 * Lista de seguidores e de seguindo em modal.
 *
 * As duas abas usam a mesma tela porque a pergunta e a mesma: quem esta
 * conectado a este perfil. Cada linha mostra foto, nome e quantas artes a
 * pessoa publicou; perfil desligado aparece sem link, como na tag dos zines.
 */
export default function ListaDeConexoes({
        autorId,
        autorNome,
        tipoInicial,
        followersCount,
        followingCount,
        onFechar,
}: Props): JSX.Element {
        const [tipo, setTipo] = useState<TipoConexao>(tipoInicial);
        const [estado, setEstado] = useState<Estado>({ fase: "carregando", tipo: tipoInicial });
        const [tentativa, setTentativa] = useState(0);
        const cartao = useRef<HTMLDivElement>(null);
        const anterior = useRef<HTMLElement | null>(null);

        useEffect(() => {
                let vivo = true;

                void listarConexoes(autorId, tipo).then((resultado) => {
                        if (!vivo) {
                                return;
                        }

                        setEstado(
                                resultado.ok
                                        ? { fase: "pronto", tipo, conexoes: resultado.conexoes }
                                        : { fase: "erro", tipo, motivo: resultado.motivo }
                        );
                });

                return () => {
                        vivo = false;
                };
        }, [autorId, tipo, tentativa]);

        useEffect(() => {
                anterior.current = document.activeElement as HTMLElement | null;
                cartao.current?.focus();

                return () => {
                        anterior.current?.focus();
                };
        }, []);

        const atual: Estado = estado.tipo === tipo ? estado : { fase: "carregando", tipo };

        const aoTeclar = useCallback(
                (evento: KeyboardEvent<HTMLDivElement>): void => {
                        if (evento.key === "Escape") {
                                evento.stopPropagation();
                                onFechar();
                                return;
                        }

                        if (evento.key !== "Tab" || !cartao.current) {
                                return;
                        }

                        const focaveis = cartao.current.querySelectorAll<HTMLElement>(
                                'button:not([disabled]), a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
                        );

                        if (focaveis.length === 0) {
                                return;
                        }

                        const primeiro = focaveis[0];
                        const ultimo = focaveis[focaveis.length - 1];

                        if (evento.shiftKey && document.activeElement === primeiro) {
                                evento.preventDefault();
                                ultimo.focus();
                        } else if (!evento.shiftKey && document.activeElement === ultimo) {
                                evento.preventDefault();
                                primeiro.focus();
                        }
                },
                [onFechar]
        );

        return (
                <div
                        className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 px-4 py-8"
                        onClick={onFechar}
                        onKeyDown={aoTeclar}
                >
                        <div
                                ref={cartao}
                                role="dialog"
                                aria-modal="true"
                                aria-labelledby="lista-conexoes-titulo"
                                tabIndex={-1}
                                onClick={(evento) => evento.stopPropagation()}
                                className="flex max-h-[85vh] w-full max-w-md flex-col rounded-2xl border border-zinc-300 bg-[var(--surface)] text-[var(--foreground)] shadow-xl outline-none dark:border-zinc-700"
                                data-testid="lista-de-conexoes"
                        >
                                <div className="flex items-start justify-between gap-3 border-b border-zinc-200 px-5 py-4 dark:border-zinc-700">
                                        <div>
                                                <h2 id="lista-conexoes-titulo" className="text-lg font-bold">
                                                        Conexões
                                                </h2>
                                                <p className="text-sm text-[var(--muted)]">{autorNome}</p>
                                        </div>
                                        <button
                                                type="button"
                                                onClick={onFechar}
                                                aria-label="Fechar lista"
                                                className="rounded-full p-1 text-[var(--muted)] transition hover:text-[var(--foreground)]"
                                        >
                                                <GrClose aria-hidden size={20} />
                                        </button>
                                </div>

                                <div role="tablist" aria-label="Tipo de conexão" className="flex gap-1 px-5 pt-3">
                                        <button
                                                type="button"
                                                role="tab"
                                                aria-selected={tipo === "followers"}
                                                onClick={() => setTipo("followers")}
                                                className={`rounded-full px-3 py-1.5 text-sm font-semibold transition ${
                                                        tipo === "followers"
                                                                ? "bg-[var(--purple-dark)] text-white"
                                                                : "text-[var(--muted)] hover:text-[var(--foreground)]"
                                                }`}
                                        >
                                                Seguidores ({followersCount})
                                        </button>
                                        <button
                                                type="button"
                                                role="tab"
                                                aria-selected={tipo === "following"}
                                                onClick={() => setTipo("following")}
                                                className={`rounded-full px-3 py-1.5 text-sm font-semibold transition ${
                                                        tipo === "following"
                                                                ? "bg-[var(--purple-dark)] text-white"
                                                                : "text-[var(--muted)] hover:text-[var(--foreground)]"
                                                }`}
                                        >
                                                Seguindo ({followingCount})
                                        </button>
                                </div>

                                <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4" aria-live="polite">
                                        {atual.fase === "carregando" ? (
                                                <p className="py-8 text-center text-sm text-[var(--muted)]">
                                                        Carregando…
                                                </p>
                                        ) : null}

                                        {atual.fase === "erro" ? (
                                                <div className="py-8 text-center">
                                                        <p role="alert" className="mb-3 text-sm text-[var(--foreground)]">
                                                                {atual.motivo}
                                                        </p>
                                                        <button
                                                                type="button"
                                                                onClick={() => {
                                                                        setEstado({ fase: "carregando", tipo });
                                                                        setTentativa((valor) => valor + 1);
                                                                }}
                                                                className="text-sm font-semibold text-[var(--accent)] underline"
                                                        >
                                                                Tentar de novo
                                                        </button>
                                                </div>
                                        ) : null}

                                        {atual.fase === "pronto" && atual.conexoes.length === 0 ? (
                                                <p className="py-8 text-center text-sm text-[var(--muted)]">
                                                        {tipo === "followers"
                                                                ? "Ninguém segue este autor ainda."
                                                                : "Este autor ainda não segue ninguém."}
                                                </p>
                                        ) : null}

                                        {atual.fase === "pronto" && atual.conexoes.length > 0 ? (
                                                <ul className="space-y-1">
                                                        {atual.conexoes.map((conexao, indice) => {
                                                                const nome = nomeDe(conexao);
                                                                const inicial = nome.slice(0, 1).toUpperCase();
                                                                const conteudo = (
                                                                        <>
                                                                                {conexao.avatarUrl ? (
                                                                                        // eslint-disable-next-line @next/next/no-img-element
                                                                                        <img
                                                                                                src={conexao.avatarUrl}
                                                                                                alt=""
                                                                                                className="h-10 w-10 shrink-0 rounded-full border border-zinc-300 object-cover dark:border-zinc-700"
                                                                                        />
                                                                                ) : (
                                                                                        <span
                                                                                                aria-hidden="true"
                                                                                                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-zinc-300 bg-zinc-100 text-sm font-semibold text-[var(--muted)] dark:border-zinc-700 dark:bg-zinc-800"
                                                                                        >
                                                                                                {inicial}
                                                                                        </span>
                                                                                )}
                                                                                <span className="min-w-0">
                                                                                        <span className="block truncate font-semibold">{nome}</span>
                                                                                        {conexao.username ? (
                                                                                                <span className="block truncate text-xs text-[var(--muted)]">
                                                                                                        @{conexao.username}
                                                                                                </span>
                                                                                        ) : null}
                                                                                        <span className="block text-xs text-[var(--muted)]">
                                                                                                {textoDeArtes(conexao.zinesCount)}
                                                                                        </span>
                                                                                </span>
                                                                        </>
                                                                );

                                                                return (
                                                                        <li key={conexao.id ?? `${nome}-${indice}`}>
                                                                                {conexao.id ? (
                                                                                        <Link
                                                                                                href={`/Perfil/${conexao.id}`}
                                                                                                onClick={onFechar}
                                                                                                className="flex items-center gap-3 rounded-xl px-2 py-2 transition hover:bg-zinc-100 dark:hover:bg-zinc-800"
                                                                                        >
                                                                                                {conteudo}
                                                                                        </Link>
                                                                                ) : (
                                                                                        <div className="flex items-center gap-3 px-2 py-2">{conteudo}</div>
                                                                                )}
                                                                        </li>
                                                                );
                                                        })}
                                                </ul>
                                        ) : null}
                                </div>
                        </div>
                </div>
        );
}
