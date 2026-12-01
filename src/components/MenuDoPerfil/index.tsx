"use client";

import Link from "next/link";
import { useCallback, useState, type JSX } from "react";
import {
        HiOutlineArrowRightOnRectangle,
        HiOutlineCog6Tooth,
        HiOutlinePencil,
} from "react-icons/hi2";
import AvatarDoUsuario from "@/components/AvatarDoUsuario";
import ModalSair from "@/components/BotaoEntrar/ModalSair";
import { useSession } from "@/hooks/useSession";

const ITEM = `
        flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold
        transition-colors hover:bg-zinc-900/5 dark:hover:bg-white/10
`;

const SEPARADOR = "my-1 border-t border-zinc-200 dark:border-zinc-700";

type Props = {
        variante?: "desktop" | "mobile";
        onNavegar?: () => void;
};

/**
 * Conta de quem entrou, com a foto no lugar do nome no desktop.
 *
 * O menu do desktop abre no hover e no teclado. No mobile ele vira a secao de
 * conta do hamburguer: foto, nome, edicao e saida, sem duplicar o fluxo de
 * confirmacao de saída.
 */
export default function MenuDoPerfil({
        variante = "desktop",
        onNavegar,
}: Props): JSX.Element | null {
        const { sessao, desconectar } = useSession();
        const [aberto, setAberto] = useState(false);
        const [comFoco, setComFoco] = useState(false);
        const [confirmandoSaida, setConfirmandoSaida] = useState(false);
        const [saindo, setSaindo] = useState(false);

        const confirmarSaida = useCallback(async (): Promise<void> => {
                setSaindo(true);

                try {
                        await desconectar();
                        setConfirmandoSaida(false);
                        setAberto(false);
                        onNavegar?.();
                } finally {
                        setSaindo(false);
                }
        }, [desconectar, onNavegar]);

        if (sessao.status !== "autenticado") {
                return null;
        }

        const { user } = sessao;
        const nome = user.name?.trim() || user.email;

        const modal = (
                <ModalSair
                        aberto={confirmandoSaida}
                        ocupado={saindo}
                        onCancelar={() => setConfirmandoSaida(false)}
                        onConfirmar={() => void confirmarSaida()}
                />
        );

        if (variante === "mobile") {
                return (
                        <div className="w-full space-y-1" data-testid="menu-perfil-mobile">
                                <Link
                                        href={`/Perfil/${user.id}`}
                                        onClick={onNavegar}
                                        className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-zinc-900/5 dark:hover:bg-white/10"
                                >
                                        <AvatarDoUsuario user={user} className="h-11 w-11 text-base" />
                                        <span className="min-w-0">
                                                <span className="block truncate text-base font-semibold text-[var(--foreground)]">
                                                        {nome}
                                                </span>
                                                <span className="block truncate text-sm font-normal text-[var(--muted)]">
                                                        {user.email}
                                                </span>
                                        </span>
                                </Link>

                                <Link href="/Perfil/editar" onClick={onNavegar} className={ITEM}>
                                        <HiOutlinePencil aria-hidden className="h-5 w-5 shrink-0 text-[var(--muted)]" />
                                        Editar perfil
                                </Link>

                                <button
                                        type="button"
                                        onClick={() => setConfirmandoSaida(true)}
                                        className={`${ITEM} text-[var(--accent-warm)]`}
                                >
                                        <HiOutlineArrowRightOnRectangle
                                                aria-hidden
                                                className="h-5 w-5 shrink-0"
                                        />
                                        Sair
                                </button>

                                {modal}
                        </div>
                );
        }

        return (
                <div
                        className="relative"
                        data-testid="menu-do-perfil"
                        onMouseEnter={() => setAberto(true)}
                        onMouseLeave={() => {
                                if (!comFoco) {
                                        setAberto(false);
                                }
                        }}
                        onFocus={() => {
                                setComFoco(true);
                                setAberto(true);
                        }}
                        onBlur={(evento) => {
                                if (!evento.currentTarget.contains(evento.relatedTarget)) {
                                        setComFoco(false);
                                        setAberto(false);
                                }
                        }}
                        onKeyDown={(evento) => {
                                if (evento.key === "Escape") {
                                        setAberto(false);
                                }
                        }}
                >
                        <button
                                type="button"
                                onClick={() => setAberto((atual) => !atual)}
                                aria-haspopup="menu"
                                aria-expanded={aberto}
                                aria-controls="menu-do-perfil-opcoes"
                                aria-label={`Abrir menu de ${nome}`}
                                className="
                                        rounded-full ring-offset-2 ring-offset-[var(--background)]
                                        transition focus-visible:outline-none focus-visible:ring-2
                                        focus-visible:ring-[var(--accent)]
                                "
                        >
                                <AvatarDoUsuario user={user} className="h-10 w-10 text-sm" />
                        </button>

                        {aberto ? (
                                <div
                                        id="menu-do-perfil-opcoes"
                                        role="menu"
                                        aria-label="Menu da conta"
                                        className="absolute right-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-2xl border border-zinc-300 bg-[var(--surface)] p-1.5 shadow-xl dark:border-zinc-700"
                                >
                                        <div className="px-3 py-2">
                                                <p className="truncate text-sm font-semibold text-[var(--foreground)]">
                                                        {nome}
                                                </p>
                                                <p className="truncate text-xs text-[var(--muted)]">{user.email}</p>
                                        </div>

                                        <div className={SEPARADOR} />

                                        <Link
                                                href="/Perfil/editar"
                                                role="menuitem"
                                                onClick={() => setAberto(false)}
                                                className={ITEM}
                                        >
                                                <HiOutlinePencil
                                                        aria-hidden
                                                        className="h-4 w-4 shrink-0 text-[var(--muted)]"
                                                />
                                                Editar perfil
                                        </Link>
                                        <Link
                                                href="/Configuracoes"
                                                role="menuitem"
                                                onClick={() => setAberto(false)}
                                                className={ITEM}
                                        >
                                                <HiOutlineCog6Tooth
                                                        aria-hidden
                                                        className="h-4 w-4 shrink-0 text-[var(--muted)]"
                                                />
                                                Configurações
                                        </Link>

                                        <div className={SEPARADOR} />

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
                                </div>
                        ) : null}

                        {modal}
                </div>
        );
}
