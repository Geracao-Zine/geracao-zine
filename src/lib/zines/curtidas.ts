/**
 * Texto da contagem de curtidas, no singular e no plural.
 *
 * Mora fora do componente porque nao ha teste de componente no projeto: aqui a
 * regra fica em funcao pura e o teste a exercita sem montar a tela.
 */
export function textoDeCurtidas(total: number): string {
        const numero = Number.isFinite(total) && total > 0 ? Math.floor(total) : 0;

        return numero === 1 ? "1 curtida" : `${numero} curtidas`;
}

/**
 * Numero exibido ao lado do coracao.
 *
 * Zero nao vira texto: o botao continua com o coracao vazio, sem um "0" ao lado.
 */
export function numeroDeCurtidas(total: number): number | null {
        const numero = Number.isFinite(total) && total > 0 ? Math.floor(total) : 0;

        return numero > 0 ? numero : null;
}

/**
 * Total depois de desfavoritar.
 *
 * O DELETE responde 204 sem corpo, entao o numero nao vem da API. Aqui ele cai
 * um a partir do que a tela ja mostrava, sem descer de zero: o coracao so fica
 * aceso quando aquela conta favoritou, entao o estado anterior era pelo menos 1.
 */
export function curtidasAposDesfavoritar(totalAtual: number): number {
        const atual = Number.isFinite(totalAtual) && totalAtual > 0 ? Math.floor(totalAtual) : 0;

        return Math.max(0, atual - 1);
}
