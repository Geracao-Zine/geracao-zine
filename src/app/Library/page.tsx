import type { Metadata } from "next";
import BibliotecaDaHome from "@/components/BibliotecaDaHome";

export const metadata: Metadata = {
	title: "Biblioteca | Geração Zine",
	description: "Leia e compartilhe os zines publicados pela comunidade.",
};

export default function BibliotecaPage() {
	return (
		<main className="min-h-[var(--altura-conteudo)] bg-[var(--background)] text-[var(--foreground)]">
			<BibliotecaDaHome />
		</main>
	);
}