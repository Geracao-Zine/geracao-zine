"use client";

import { useCallback, useMemo, type JSX } from "react";
import LibraryNav, { type Aba } from "@/components/LibraryNav";
import { useSecoesDaBarra } from "@/components/BarraInferior/secoes";
import { useSession } from "@/hooks/useSession";

/**
 * Menu da conta na home: as mesmas secoes da biblioteca, com o mesmo desenho.
 *
 * Aparece para todo mundo, como em /Library. Quem esta logado ve as tres secoes;
 * visitante ve so "Biblioteca", porque "Meus" e "Favoritos" seriam listas que
 * ele nao tem. Cada item e um link para `/Library?aba=...`, onde as listas
 * existem, entao a aba selecionada continua tendo uma unica fonte de verdade.
 */
export default function AtalhosDaConta(): JSX.Element {
	const { sessao } = useSession();
	const autenticado = sessao.status === "carregando" ? null : sessao.status === "autenticado";

	const href = useCallback((aba: Aba): string => `/Library?aba=${aba}`, []);
	const selecionar = useCallback((): void => {}, []);

	const secoes = useMemo(
		() => <LibraryNav aba={null} onSelect={selecionar} href={href} autenticado={autenticado} />,
		[autenticado, href, selecionar]
	);
	useSecoesDaBarra(secoes);

	// No celular as secoes entram na BarraInferior. No desktop, que nao tem barra
	// inferior, elas se desenham aqui como a pilula da biblioteca.
	return (
		<div className="hidden md:block md:mb-8">
			<LibraryNav aba={null} onSelect={selecionar} href={href} autenticado={autenticado} />
		</div>
	);
}
