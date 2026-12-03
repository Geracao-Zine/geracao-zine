"use client";

import { useCallback } from "react";
import { deveOfertarMigracao } from "@/domain";
import type { DraftStorage } from "@/lib/draft-storage";
import {
	clearDraft,
	registrarDecisao,
} from "@/lib/draft-storage";
import type { DecisaoMigracao } from "@/lib/draft-storage";

export type Migracao = {
	/** Ha um rascunho deste navegador esperando resposta. */
	oferta: boolean;
	/** Leva o rascunho para a conta e apaga a copia do navegador. */
	aceitar: () => void;
	/** Mantem a copia do navegador e fecha a oferta. */
	recusar: () => void;
};

type Opcoes = {
	/** Lido no clique, nao no render: `localStorage` pode nem existir no servidor. */
	lerStorage: () => DraftStorage | null;
	/** Este navegador tem rascunho escrito antes do login. */
	tinhaRascunhoLocal: boolean;
	autenticado: boolean;
	/** A conta ja gravou o texto ao menos uma vez. */
	contaGravada: boolean;
	/** Decisao ja tomada neste navegador; `null` quando ainda nao houve oferta. */
	decisao: DecisaoMigracao | null;
	/** Avisa o editor para reler a decisao depois de uma resposta. */
	aoResponder: (decisao: DecisaoMigracao) => void;
};

/**
 * Oferta de levar para a conta o rascunho escrito antes de entrar.
 *
 * O espelhamento automatico ja grava o texto na conta assim que ha sessao, entao
 * nao ha dado a resgatar: o que faltava era a pessoa saber que o rascunho mudou
 * de lugar e poder escolher entre manter ou apagar a copia do navegador.
 *
 * A copia local so e apagada quando a conta confirma a gravacao. Se a gravacao
 * falhar, `contaGravada` continua falso, a oferta nao aparece e o unico
 * exemplar permanece no navegador. Recusar tambem nao toca em nada.
 */
export function useMigrarRascunho({
	lerStorage,
	tinhaRascunhoLocal,
	autenticado,
	contaGravada,
	decisao,
	aoResponder,
}: Opcoes): Migracao {
	const oferta = deveOfertarMigracao({
		tinhaRascunhoLocal,
		autenticado,
		contaGravada,
		decisao,
	});

	// A oferta so aparece depois de `contaGravada`, e `deveOfertarMigracao` garante
	// isso: aqui a conta ja tem o texto, entao apagar a copia nao arrisca o unico
	// exemplar.
	const aceitar = useCallback((): void => {
		const storage = lerStorage();

		// A decisao guardada impede que a oferta volte quando o editor voltar a
		// espelhar no navegador depois de um recarregamento.
		clearDraft(storage);
		registrarDecisao(storage, "aceito");
		aoResponder("aceito");
	}, [lerStorage, aoResponder]);

	// Recusar nao apaga nada: a copia do navegador continua sendo o exemplar que a
	// pessoa escolheu manter. A decisao fica guardada para a oferta nao insistir.
	const recusar = useCallback((): void => {
		registrarDecisao(lerStorage(), "recusado");
		aoResponder("recusado");
	}, [lerStorage, aoResponder]);

	return { oferta, aceitar, recusar };
}
