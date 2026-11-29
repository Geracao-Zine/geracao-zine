"use client";

import { useCallback, useMemo, type JSX } from "react";
import LibraryNav, { type Aba } from "@/components/LibraryNav";
import { useSecoesDaBarra } from "@/components/BarraInferior/secoes";
import { useSession } from "@/hooks/useSession";

/**
 * Menu da conta na home: as mesmas secoes da biblioteca, com o mesmo desenho.
 *
 * So aparece para quem esta logado: visitante nao tem "Meus" nem "Favoritos"
 * para abrir. Cada item e um link para `/Library?aba=...`, onde as listas
 * existem, entao a aba selecionada continua tendo uma unica fonte de verdade.
 */
export default function AtalhosDaConta(): JSX.Element | null {
	const { sessao } = useSession();
	const autenticado = sessao.status === "autenticado";

	const href = useCallback((aba: Aba): string => `/Library?aba=${aba}`, []);
	const selecionar = useCallback((): void => {}, []);

	// A sessao chega depois da primeira pintura; ate la nada e registrado, para
	// a barra do celular nao piscar com atalhos de uma conta que talvez nao exista.
	const secoes = useMemo(
		() =>
			autenticado ? (
				<LibraryNav aba={null} onSelect={selecionar} href={href} />
			) : null,
		[autenticado, href, selecionar]
	);
	useSecoesDaBarra(secoes);

	if (!autenticado) {
		return null;
	}

	// No celular as secoes entram na BarraInferior. No desktop, que nao tem barra
	// inferior, elas se desenham aqui como a pilula da biblioteca.
	return (
		<div className="hidden md:block md:mb-8">
			<LibraryNav aba={null} onSelect={selecionar} href={href} />
		</div>
	);
}
