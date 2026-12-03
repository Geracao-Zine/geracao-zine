import type { ZineDraft } from "../domain/index.ts";
import { parseDraft, serializeDraft } from "../domain/index.ts";

export const DRAFT_STORAGE_KEY = "geracao-zine:draft";

/**
 * Resposta dada a oferta de levar o rascunho deste navegador para a conta.
 *
 * Sem guardar a resposta, a oferta voltaria a cada recarregamento: o editor segue
 * espelhando no navegador, entao o rascunho local sempre existe. A decisao e por
 * navegador e some quando o autor comeca um zine novo.
 */
export const MIGRACAO_KEY = "geracao-zine:migracao";

export type DraftStorage = {
	getItem: (key: string) => string | null;
	setItem: (key: string, value: string) => void;
	removeItem: (key: string) => void;
};

/**
 * `localStorage` nao existe no servidor nem quando o navegador bloqueia
 * armazenamento (modo privado, politica de cookies). Nesses casos a aplicacao
 * segue funcionando, so sem rascunho entre recarregamentos.
 */
export function browserStorage(): DraftStorage | null {
	if (typeof window === "undefined") {
		return null;
	}

	try {
		return window.localStorage;
	} catch {
		return null;
	}
}

export function loadDraft(storage: DraftStorage | null): ZineDraft | null {
	if (!storage) {
		return null;
	}

	try {
		return parseDraft(storage.getItem(DRAFT_STORAGE_KEY));
	} catch {
		return null;
	}
}

export function saveDraft(storage: DraftStorage | null, draft: ZineDraft): void {
	if (!storage) {
		return;
	}

	try {
		storage.setItem(DRAFT_STORAGE_KEY, serializeDraft(draft));
	} catch {
		// cota cheia ou armazenamento bloqueado: perder o rascunho e aceitavel,
		// quebrar a edicao nao e
	}
}

export function clearDraft(storage: DraftStorage | null): void {
	if (!storage) {
		return;
	}

	try {
		storage.removeItem(DRAFT_STORAGE_KEY);
	} catch {
		// idem acima
	}
}

export type DecisaoMigracao = "aceito" | "recusado";

export function decisaoDeMigracao(storage: DraftStorage | null): DecisaoMigracao | null {
	if (!storage) {
		return null;
	}

	try {
		const valor = storage.getItem(MIGRACAO_KEY);

		return valor === "aceito" || valor === "recusado" ? valor : null;
	} catch {
		return null;
	}
}

export function registrarDecisao(storage: DraftStorage | null, decisao: DecisaoMigracao): void {
	if (!storage) {
		return;
	}

	try {
		storage.setItem(MIGRACAO_KEY, decisao);
	} catch {
		// Sem a marca a oferta volta, o que e incomodo, nao perda.
	}
}

export function limparDecisao(storage: DraftStorage | null): void {
	if (!storage) {
		return;
	}

	try {
		storage.removeItem(MIGRACAO_KEY);
	} catch {
		// idem acima
	}
}
