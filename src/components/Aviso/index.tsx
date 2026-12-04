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
                                                toast: "!rounded-xl !border-zinc-300 !bg-[var(--background)] !text-[var(--foreground)] !shadow-xl dark:!border-zinc-700",
                                                title: "!text-sm !font-semibold",
                                                description: "!text-xs !text-[var(--muted)]",
                                                closeButton:
                                                        "!border-zinc-300 !bg-[var(--background)] !text-[var(--foreground)] dark:!border-zinc-700",
                                        },
                                }}
                                icons={{
                                        success: <HiCheckCircle className="h-5 w-5 text-[var(--accent)]" />,
                                        error: (
                                                <HiOutlineExclamationTriangle className="h-5 w-5 text-[var(--orange)]" />
                                        ),
                                        info: <HiInformationCircle className="h-5 w-5 text-[var(--accent)]" />,
                                }}
                        />
                </>
        );
}

export { toast };
