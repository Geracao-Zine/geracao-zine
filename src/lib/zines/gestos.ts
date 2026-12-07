/**
 * Regras do gesto de folhear no celular.
 *
 * Ficam fora do componente para poderem ser testadas sem navegador: a decisao
 * de trocar de pagina e so aritmetica sobre a distancia andada pelo dedo.
 */

/** Distancia minima, em pixels, para o arrasto trocar de pagina. */
export const LIMIAR_DE_ARRASTO = 48;

/** Quanto o dedo precisa andar antes de o gesto virar folhear ou rolagem. */
export const LIMIAR_DE_INTENCAO = 12;

/**
 * Diz se o gesto e horizontal.
 *
 * Um arrasto na diagonal conta como vertical quando anda mais em Y: rolar a
 * pagina nao pode trocar de folha no meio do caminho.
 */
export function intencaoHorizontal(dx: number, dy: number): boolean {
	return Math.abs(dx) > Math.abs(dy);
}

/**
 * Pagina de destino depois de soltar o dedo.
 *
 * Arrastar para a esquerda (dx negativo) avanca: o conteudo acompanha o dedo,
 * como num papel. Nas pontas o indice nao passa do primeiro nem do ultimo.
 */
export function paginaAposArrasto(
	indice: number,
	total: number,
	dx: number,
	limiar: number = LIMIAR_DE_ARRASTO
): number {
	if (dx <= -limiar) {
		return Math.min(total - 1, indice + 1);
	}

	if (dx >= limiar) {
		return Math.max(0, indice - 1);
	}

	return indice;
}

/**
 * Deslocamento mostrado durante o arrasto.
 *
 * Na primeira e na ultima pagina o papel resiste: o dedo anda tres vezes mais
 * que a folha, e o gesto deixa claro que nao ha pagina daquele lado.
 */
export function deslocamentoVisivel(dx: number, indice: number, total: number): number {
	const semPaginaAdiante = dx < 0 && indice === total - 1;
	const semPaginaAtras = dx > 0 && indice === 0;

	return semPaginaAdiante || semPaginaAtras ? dx / 3 : dx;
}
