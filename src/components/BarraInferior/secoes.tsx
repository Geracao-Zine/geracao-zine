"use client";

import {
	createContext,
	useContext,
	useEffect,
	useState,
	type Dispatch,
	type JSX,
	type ReactNode,
	type SetStateAction,
} from "react";

type Valor = Dispatch<SetStateAction<ReactNode>>;

const SecoesContext = createContext<Valor | null>(null);
const SecoesAtivas = createContext<ReactNode>(null);

/**
 * Põe as seções da página dentro da barra inferior do celular.
 *
 * A barra pertence ao layout, mas as abas da biblioteca só existem em
 * /Library e dependem do estado daquela página. Assim a barra não precisa
 * conhecer rota nenhuma: a página se registra.
 */
export function useSecoesDaBarra(secoes: ReactNode): void {
	const definir = useContext(SecoesContext);

	useEffect(() => {
		if (!definir) {
			return;
		}

		definir(secoes);

		// Ao sair da página as seções dela não podem sobrar na barra.
		return () => definir(null);
	}, [definir, secoes]);
}

/** Seções que a página atual registrou, ou `null` quando ela não tem nenhuma. */
export function useSecoesAtivas(): ReactNode {
	return useContext(SecoesAtivas);
}

type Props = {
	children: ReactNode;
};

/**
 * Fica no layout, acima da barra e das páginas. Precisa envolver as duas: se o
 * provedor morasse dentro da barra, as páginas — irmãs dela — não alcançariam
 * o contexto e o registro nunca chegaria.
 */
export function ProvedorDeSecoes({ children }: Props): JSX.Element {
	const [secoes, setSecoes] = useState<ReactNode>(null);

	return (
		<SecoesContext.Provider value={setSecoes}>
			<SecoesAtivas.Provider value={secoes}>{children}</SecoesAtivas.Provider>
		</SecoesContext.Provider>
	);
}
