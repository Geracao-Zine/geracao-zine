import type { Metadata } from "next";
import Link from "next/link";
import DocumentoLegal from "@/components/DocumentoLegal";
import { PRIVACIDADE_HTML } from "@/lib/legal/docs";

export const metadata: Metadata = {
        title: "Política de Privacidade · Geração Zine",
        description: "Política de Privacidade do Geração Zine, versão 0.1 beta.",
};

export default function PrivacidadePage() {
        return (
                <main className="min-h-[var(--altura-conteudo)] bg-[var(--background)] text-[var(--foreground)]">
                        <section className="mx-auto max-w-3xl px-5 py-12 sm:px-8 sm:py-16">
                                <Link
                                        href="/"
                                        className="text-sm font-semibold text-[var(--accent)] underline-offset-2 hover:underline"
                                >
                                        ← Voltar para o início
                                </Link>
                                <DocumentoLegal
                                        html={PRIVACIDADE_HTML}
                                        className="mt-6 rounded-2xl border border-zinc-300 bg-[var(--surface)] p-5 shadow-lg sm:p-10 dark:border-zinc-700"
                                />
                        </section>
                </main>
        );
}
