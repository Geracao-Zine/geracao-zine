"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type JSX } from "react";
import {
        HiOutlineArrowRightOnRectangle,
        HiOutlineBars3,
        HiOutlineCog6Tooth,
        HiOutlinePencil,
} from "react-icons/hi2";
import AvatarDoUsuario from "@/components/AvatarDoUsuario";
import BotaoEntrar from "@/components/BotaoEntrar";
import ModalSair from "@/components/BotaoEntrar/ModalSair";
import NavLinks from "@/components/NavLinks";
import { useSession } from "@/hooks/useSession";

const ITEM = `
        flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold
        transition-colors hover:bg-zinc-900/5 dark:hover:bg-white/10
`;

const SEPARADOR = "my-1 border-t border-zinc-200 dark:border-zinc-700";

/**
 * Menu unico do desktop.
 *
 * Repete as acoes do hamburguer do celular para que conta e configuracoes nao
 * fiquem escondidas atras do avatar. O gatilho mostra a foto de quem entrou e
 * abre um painel com navegacao, perfil, configuracoes e saida; sem sessao, o
 * mesmo painel oferece o login.
 */
export default function MenuDoSiteDesktop(): JSX.Element {
        const { sessao, desconectar } = useSession();
        const [aberto, setAberto] = useState(false);
        const [confirmandoSaida, setConfirmandoSaida] = useState(false);
        const [saindo, setSaindo] = useState(false);
        const container = useRef<HTMLDivElement>(null);
        const autenticado = sessao.status === "autenticado";

        const fechar = useCallback((): void => setAberto(false), []);

        useEffect(() => {
                const fecharNoHistorico = (): void => setAberto(false);
                window.addEventListener("popstate", fecharNoHistorico);
                return () => window.removeEventListener("popstate", fecharNoHistorico);
        }, []);

        useEffect(() => {
                if (!aberto) {
                        return;
                }

                const fecharNoEsc = (evento: KeyboardEvent): void => {
                        if (evento.key === "Escape") {
                                setAberto(false);
                        }
                };
                const fecharFora = (evento: MouseEvent): void => {
                        if (!container.current?.contains(evento.target as Node)) {
                                setAberto(false);
                        }
                };

                document.addEventListener("keydown", fecharNoEsc);
                document.addEventListener("mousedown", fecharFora);
                return () => {
                        document.removeEventListener("keydown", fecharNoEsc);
                        document.removeEventListener("mousedown", fecharFora);
                };
        }, [aberto]);

        const confirmarSaida = useCallback(async (): Promise<void> => {
                setSaindo(true);

                try {
                        await desconectar();
                        setConfirmandoSaida(false);
                        setAberto(false);
                } finally {
                        setSaindo(false);
                }
        }, [desconectar]);

        const nome = autenticado ? sessao.user.name?.trim() || sessao.user.email : "";

        return (
                <div ref={container} className="relative" data-testid="menu-do-site-desktop">
                        <button
                                type="button"
                                onClick={() => setAberto((atual) => !atual)}
                                aria-haspopup="menu"
                                aria-expanded={aberto}
                                aria-controls="menu-do-site-desktop-opcoes"
                                aria-label={autenticado ? `Abrir menu de ${nome}` : "Abrir menu do site"}
                                className="
                                        flex items-center gap-2 rounded-full border border-zinc-300 px-3 py-1.5
                                        text-sm font-semibold transition-colors
                                        hover:border-zinc-400 hover:bg-zinc-900/5
                                        dark:border-zinc-700 dark:hover:border-zinc-600 dark:hover:bg-white/10
                                "
                        >
                                {autenticado ? (
                                        <AvatarDoUsuario user={sessao.user} className="h-7 w-7 text-xs" />
                                ) : null}
                                <HiOutlineBars3 aria-hidden className="h-5 w-5 shrink-0" />
                                <span>Menu</span>
                        </button>

                        {aberto ? (
                                <div
                                        id="menu-do-site-desktop-opcoes"
                                        role="menu"
                                        aria-label="Menu do site"
                                        className="absolute right-0 top-full z-50 mt-2 max-h-[calc(100vh-5rem)] w-72 overflow-y-auto rounded-2xl border border-zinc-300 bg-[var(--surface)] p-1.5 shadow-xl dark:border-zinc-700"
                                >
                                        {autenticado ? (
                                                <section aria-label="Conta" className="p-1.5">
                                                        <Link
                                                                href={`/Perfil/${sessao.user.id}`}
                                                                role="menuitem"
                                                                onClick={fechar}
                                                                className="flex min-w-0 items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-zinc-900/5 dark:hover:bg-white/10"
                                                        >
                                                                <AvatarDoUsuario
                                                                        user={sessao.user}
                                                                        className="h-10 w-10 text-sm"
                                                                />
                                                                <span className="min-w-0">
                                                                        <span className="block truncate text-sm font-semibold text-[var(--foreground)]">
                                                                                {nome}
                                                                        </span>
                                                                        <span className="block truncate text-xs font-normal text-[var(--muted)]">
                                                                                {sessao.user.email}
                                                                        </span>
                                                                </span>
                                                        </Link>

                                                        <Link
                                                                href="/Perfil/editar"
                                                                role="menuitem"
                                                                onClick={fechar}
                                                                className={ITEM}
                                                        >
                                                                <HiOutlinePencil
                                                                        aria-hidden
                                                                        className="h-4 w-4 shrink-0 text-[var(--muted)]"
                                                                />
                                                                Editar perfil
                                                        </Link>
                                                </section>
                                        ) : (
                                                <section aria-label="Entrar na conta" className="p-2">
                                                        <BotaoEntrar onNavegar={fechar} />
                                                </section>
                                        )}

                                        <div className={SEPARADOR} />

                                        <section aria-labelledby="menu-do-site-navegacao" className="p-1.5">
                                                <p
                                                        id="menu-do-site-navegacao"
                                                        className="mb-1 px-3 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted)]"
                                                >
                                                        Navegação
                                                </p>
                                                <NavLinks variante="menu" conta={autenticado} onClick={fechar} />
                                        </section>

                                        {autenticado ? (
                                                <>
                                                        <div className={SEPARADOR} />

                                                        <section aria-label="Ações da conta" className="p-1.5">
                                                                <Link
                                                                        href="/Configuracoes"
                                                                        role="menuitem"
                                                                        onClick={fechar}
                                                                        className={ITEM}
                                                                >
                                                                        <HiOutlineCog6Tooth
                                                                                aria-hidden
                                                                                className="h-4 w-4 shrink-0 text-[var(--muted)]"
                                                                        />
                                                                        Configurações
                                                                </Link>

                                                                <button
                                                                        type="button"
                                                                        role="menuitem"
                                                                        onClick={() => {
                                                                                setAberto(false);
                                                                                setConfirmandoSaida(true);
                                                                        }}
                                                                        className={`${ITEM} text-[var(--accent-warm)]`}
                                                                >
                                                                        <HiOutlineArrowRightOnRectangle
                                                                                aria-hidden
                                                                                className="h-4 w-4 shrink-0"
                                                                        />
                                                                        Sair
                                                                </button>
                                                        </section>
                                                </>
                                        ) : null}
                                </div>
                        ) : null}

                        <ModalSair
                                aberto={confirmandoSaida}
                                ocupado={saindo}
                                onCancelar={() => setConfirmandoSaida(false)}
                                onConfirmar={() => void confirmarSaida()}
                        />
                </div>
        );
}
