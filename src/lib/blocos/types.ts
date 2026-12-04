import type { SavedBlockContent } from "../../domain/index.ts";

export type SavedBlock = {
	id: string;
	name: string;
	content: SavedBlockContent;
	createdAt: string;
	updatedAt: string;
};

export type ResultadoListaBlocos =
	| { ok: true; blocos: SavedBlock[] }
	| { ok: false; motivo: string };

export type ResultadoBloco =
	| { ok: true; bloco: SavedBlock }
	| { ok: false; motivo: string };

export type ResultadoExclusao = { ok: true } | { ok: false; motivo: string };

/** Estado e acoes da biblioteca compartilhados pelas telas do editor. */
export type BibliotecaDeBlocos = {
	autenticado: boolean;
	blocos: SavedBlock[];
	carregando: boolean;
	erro: string | null;
	onSalvar: (poemId: string) => Promise<void>;
	onInserir: (poemId: string, blocoId: string) => Promise<void>;
	onExcluir: (blocoId: string) => Promise<void>;
	onRecarregar: () => Promise<void>;
};
