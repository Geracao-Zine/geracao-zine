"use client";

import type { JSX, ReactNode } from "react";
import { Toaster, toast } from "sonner";
import { HiCheckCircle, HiInformationCircle, HiOutlineExclamationTriangle } from "react-icons/hi2";

/**
 * Toast do app.
 *
 * Reexporta o `toast` do sonner com o visual da marca, para que o ponto de uso
 * nao precise repetir classes. Os avisos que antes eram `alert` bloqueante
 * passam por aqui: nao travam a tela e somem sozinhos.
 */
export function ProvedorDeAvisos({ children }: { children: ReactNode }): JSX.Element {
        return (
                <>
                        {children}
                        <Toaster
                                position="bottom-center"
                                closeButton
                                offset={{ bottom: "calc(var(--barra-inferior) + 0.75rem)" }}
                                toastOptions={{
                                        classNames: {
                                                toast: "!rounded-xl !border !border-l-4 !bg-[var(--surface)] !text-[var(--foreground)] !shadow-xl",
                                                default: "!border-[var(--orange)] !border-l-[var(--orange)]",
                                                success: "!border-[var(--accent)] !border-l-[var(--accent)]",
                                                error: "!border-[var(--orange)] !border-l-[var(--orange)]",
                                                info: "!border-[var(--purple)] !border-l-[var(--purple)]",
                                                warning: "!border-[var(--orange)] !border-l-[var(--orange)]",
                                                loading: "!border-[var(--accent)] !border-l-[var(--accent)]",
                                                title: "!text-sm !font-semibold",
                                                description: "!text-xs !text-[var(--muted)]",
                                                closeButton:
                                                        "!border-[var(--orange)] !bg-[var(--surface)] !text-[var(--foreground)]",
                                        },
                                }}
                                icons={{
                                        success: <HiCheckCircle className="h-5 w-5 text-[var(--accent)]" />,
                                        error: (
                                                <HiOutlineExclamationTriangle className="h-5 w-5 text-[var(--orange)]" />
                                        ),
                                        info: <HiInformationCircle className="h-5 w-5 text-[var(--purple)]" />,
                                }}
                        />
                </>
        );
}

export { toast };
