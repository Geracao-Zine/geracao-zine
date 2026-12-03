import type { Metadata } from "next";
import BibliotecaDaHome from "@/components/BibliotecaDaHome";

export const metadata: Metadata = {
	title: "Biblioteca | Geração Zine",
	description: "Leia e compartilhe os zines publicados pela comunidade.",
};

export default function BibliotecaPage() {
	return (
		<main className="min-h-[var(--altura-conteudo)] bg-[var(--background)] text-[var(--foreground)]">
			<header className="max-w-6xl mx-auto px-6 pt-6 pb-2 text-center md:text-left">
				<h1 className="text-3xl md:text-4xl font-bold">Biblioteca</h1>
				<p className="mt-2 max-w-xl text-sm md:text-base text-[var(--muted)]">
					Leia e compartilhe os zines publicados pela comunidade.
				</p>
			</header>

			<BibliotecaDaHome />
		</main>
	);
}