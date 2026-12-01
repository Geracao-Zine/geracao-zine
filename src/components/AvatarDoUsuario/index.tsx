import type { JSX } from "react";
import type { PublicUser } from "@/lib/auth/users";

type Props = {
        user: Pick<PublicUser, "name" | "email" | "avatarUrl">;
        className?: string;
};

/**
 * Foto redonda da conta.
 *
 * A imagem vem do Google por URL, entao usamos `<img>` em vez de `next/image`
 * para nao liberar cada dominio no `next.config`. Sem foto, a inicial do nome
 * evita um circulo vazio.
 */
export default function AvatarDoUsuario({
        user,
        className = "h-10 w-10 text-sm",
}: Props): JSX.Element {
        const nome = user.name?.trim() || user.email;
        const inicial = nome.slice(0, 1).toUpperCase();

        if (user.avatarUrl) {
                return (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                                src={user.avatarUrl}
                                alt=""
                                referrerPolicy="no-referrer"
                                decoding="async"
                                className={`shrink-0 rounded-full border border-zinc-300 object-cover dark:border-zinc-700 ${className}`}
                                data-testid="avatar-do-usuario"
                        />
                );
        }

        return (
                <span
                        aria-hidden="true"
                        className={`flex shrink-0 items-center justify-center rounded-full border border-zinc-300 bg-[var(--accent-solid)] font-semibold text-white dark:border-zinc-700 ${className}`}
                        data-testid="avatar-do-usuario"
                >
                        {inicial}
                </span>
        );
}
