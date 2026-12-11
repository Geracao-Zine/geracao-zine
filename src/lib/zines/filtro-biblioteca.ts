import { FORMAT_OPTIONS, type ZineDraft, type ZineFormat } from "../../domain/index.ts";
import { draftDoZine, type ZineDaConta } from "./client.ts";

export const TODAS_AS_DOBRAS = "todas" as const;

export const TODAS_AS_CATEGORIAS = "todas" as const;

export type FiltroDeDobra = ZineFormat | typeof TODAS_AS_DOBRAS;

export const OPCOES_DE_DOBRA = FORMAT_OPTIONS.map(({ id, label }) => ({ id, label }));

const DIACRITICOS = /[\u0300-\u036f]/g;

/** Busca sem acento e sem caixa: "geracao" encontra "Geração". */
export function normalizarBusca(valor: string): string {
	return valor.normalize("NFD").replace(DIACRITICOS, "").toLocaleLowerCase("pt-BR").trim();
}

/** Dobra do rascunho salvo, ou `null` quando o conteudo antigo nao pode ser lido. */
export function dobraDoZine(zine: ZineDaConta): ZineFormat | null {
	return draftDoZine(zine)?.format ?? null;
}

function textoBuscavel(zine: ZineDaConta, draft: ZineDraft | null): string {
	const partes = [
		zine.title,
		zine.author.name,
		zine.author.username,
		zine.author.username ? `@${zine.author.username}` : null,
		draft?.cover.title,
		draft?.cover.author,
	];

	return normalizarBusca(partes.filter((parte): parte is string => typeof parte === "string").join(" "));
}

/** Aplica a busca por titulo/autor e o filtro por dobra da biblioteca. */
export function filtrarZines(
	zines: ZineDaConta[],
	termo: string,
	dobra: FiltroDeDobra
): ZineDaConta[] {
	const busca = normalizarBusca(termo);

	return zines.filter((zine) => {
		const draft = draftDoZine(zine);

		if (dobra !== TODAS_AS_DOBRAS && draft?.format !== dobra) {
			return false;
		}

		return busca.length === 0 || textoBuscavel(zine, draft).includes(busca);
	});
}
