"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { SavedBlockContent } from "@/domain";
import {
	excluirBlocoSalvo,
	listarBlocosSalvos,
	salvarBlocoSalvo,
} from "@/lib/blocos/client";
import type {
	ResultadoBloco,
	ResultadoExclusao,
	SavedBlock,
} from "@/lib/blocos/types";

export type BibliotecaDeBlocosDaConta = {
	blocos: SavedBlock[];
	carregando: boolean;
	erro: string | null;
	recarregar: () => Promise<void>;
	salvar: (
		name: string,
		content: SavedBlockContent
	) => Promise<ResultadoBloco>;
	excluir: (id: string) => Promise<ResultadoExclusao>;
};

/**
 * Lista a biblioteca da conta e mantem a tela sincronizada depois de salvar
 * ou apagar. Sem sessao, a lista fica vazia e nenhuma requisicao e feita.
 */
export function useBibliotecaDeBlocos(
	autenticado: boolean
): BibliotecaDeBlocosDaConta {
	const [blocos, setBlocos] = useState<SavedBlock[]>([]);
	const [carregado, setCarregado] = useState(false);
	const [erro, setErro] = useState<string | null>(null);
	const ativo = useRef(true);
	const carregando = autenticado && !carregado;

	useEffect(() => {
		ativo.current = true;

		return () => {
			ativo.current = false;
		};
	}, []);

	const recarregar = useCallback(async (): Promise<void> => {
		if (!autenticado) {
			setBlocos([]);
			setErro(null);
			setCarregado(false);
			return;
		}

		setCarregado(false);
		const resultado = await listarBlocosSalvos();

		if (!ativo.current) {
			return;
		}

		if (resultado.ok) {
			setBlocos(resultado.blocos);
			setErro(null);
		} else {
			setErro(resultado.motivo);
		}

		setCarregado(true);
	}, [autenticado]);

	useEffect(() => {
		if (!autenticado) {
			return;
		}

		let vivo = true;

		void listarBlocosSalvos().then((resultado) => {
			if (!vivo) {
				return;
			}

			if (resultado.ok) {
				setBlocos(resultado.blocos);
				setErro(null);
			} else {
				setErro(resultado.motivo);
			}

			setCarregado(true);
		});

		return () => {
			vivo = false;
		};
	}, [autenticado]);

	const salvar = useCallback(
		async (name: string, content: SavedBlockContent): Promise<ResultadoBloco> => {
			const resultado = await salvarBlocoSalvo(name, content);

			if (resultado.ok && ativo.current) {
				setBlocos((atuais) => [resultado.bloco, ...atuais]);
				setErro(null);
			}

			return resultado;
		},
		[]
	);

	const excluir = useCallback(async (id: string): Promise<ResultadoExclusao> => {
		const resultado = await excluirBlocoSalvo(id);

		if (resultado.ok && ativo.current) {
			setBlocos((atuais) => atuais.filter((bloco) => bloco.id !== id));
			setErro(null);
		}

		return resultado;
	}, []);

	return { blocos, carregando, erro, recarregar, salvar, excluir };
}
