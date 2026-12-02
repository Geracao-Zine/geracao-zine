"use client";

import Link from "next/link";
import type { JSX } from "react";
import { HiOutlinePencil } from "react-icons/hi2";
import AvatarDoUsuario from "@/components/AvatarDoUsuario";
import { useSession } from "@/hooks/useSession";

type Props = {
        onNavegar?: () => void;
};

/**
 * Conta no cabecalho do menu do celular.
 *
 * Fica entre o logo e o X: a identidade e o atalho para editar o perfil. As
 * acoes de saida (configuracoes e sair) vivem no rodape da BarraInferior.
 */
export default function MenuDoPerfil({ onNavegar }: Props): JSX.Element | null {
        const { sessao } = useSession();

        if (sessao.status !== "autenticado") {
                return null;
        }

        const { user } = sessao;
        const nome = user.name?.trim() || user.email;

        return (
                <div className="min-w-0 flex-1" data-testid="menu-perfil-mobile">
                        <Link
                                href={`/Perfil/${user.id}`}
                                onClick={onNavegar}
                                className="flex min-w-0 items-center gap-3 rounded-xl py-1 transition-colors hover:bg-zinc-900/5 dark:hover:bg-white/10"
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

                        <Link
                                href="/Perfil/editar"
                                onClick={onNavegar}
                                className="flex items-center gap-1.5 rounded-xl py-1 text-sm font-semibold text-[var(--muted)] transition-colors hover:text-[var(--foreground)]"
                        >
                                <HiOutlinePencil aria-hidden className="h-4 w-4 shrink-0" />
                                Editar perfil
                        </Link>
                </div>
        );
}
