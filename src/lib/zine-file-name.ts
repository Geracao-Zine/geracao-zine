import { isIsoDate } from "../domain/date.ts";
import { SLUG_FALLBACK, slugify } from "./zines/slug.ts";

/**
 * Nome do PDF entregue ao autor: o titulo da capa e a data, em ISO para os
 * arquivos ficarem em ordem cronologica na pasta de downloads.
 *
 * Reaproveita `slugify` porque ele ja resolve o que quebraria um nome de
 * arquivo: acento vira letra simples, barra e dois-pontos viram hifen (nada de
 * `../` saindo da pasta) e o tamanho fica limitado.
 *
 * Titulo sem nenhum caractere aproveitavel cai no mesmo `zine` do slug, e data
 * ausente ou invalida so some do nome — o autor ainda pode baixar o PDF.
 */
export function zineFileName(title: string, date: string): string {
	const base = slugify(title) || SLUG_FALLBACK;

	return isIsoDate(date) ? `${base}-${date}.pdf` : `${base}.pdf`;
}
