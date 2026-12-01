import type { ZineFormat } from "../../domain/format.ts";

/**
 * Passo a passo de montagem de uma dobra.
 *
 * `steps` vai na ordem em que o autor executa, comecando pela impressao.
 * `reading` explica como o leitor encontra as paginas depois de montado, que e
 * o que denuncia uma folha virada para o lado errado.
 */
export type FoldGuide = {
        sheet: string;
        steps: string[];
        reading: string;
};

/**
 * Instrucoes por dobra, escritas a partir da imposicao de cada uma.
 *
 * As dobras de leitura simples nao tem plano proprio: a montagem e so dobrar
 * na linha tracejada. As demais seguem o `spreadPlan` ou o `sheetPlan` do
 * template, e por isso a ordem das paginas aparece na ultima linha.
 */
const GUIDES: Record<ZineFormat, FoldGuide> = {
        "banner-a4": {
                sheet: "Uma folha por poesia, sem dobra.",
                steps: [
                        "Imprima em A4, retrato, sem ajustar à página.",
                        "Se for frente e verso, vire pela borda longa.",
                        "Não precisa dobrar: cada folha é uma poesia.",
                ],
                reading: "As folhas ficam soltas, na ordem em que saíram da impressora.",
        },
        "duas-colunas-vertical": {
                sheet: "Uma folha A4, retrato, dois painéis por face.",
                steps: [
                        "Imprima em A4, retrato, sem ajustar à página.",
                        "Dobre ao meio na vertical, pela linha tracejada.",
                        "Alinhe as bordas antes de passar o vinco.",
                ],
                reading: "Dobrado, o painel da esquerda é a capa; abrindo, aparecem as páginas seguintes.",
        },
        "duas-colunas-horizontal": {
                sheet: "Uma folha A4, paisagem, dois painéis por face.",
                steps: [
                        "Imprima em A4, paisagem, sem ajustar à página.",
                        "Dobre ao meio na horizontal, pela linha tracejada.",
                        "Se for frente e verso, vire pela borda longa.",
                ],
                reading: "Dobrado, o painel de cima é a capa; abrindo, aparecem as páginas seguintes.",
        },
        "quatro-retangulos": {
                sheet: "Uma folha A4, retrato, quatro painéis por face.",
                steps: [
                        "Imprima em A4, retrato, sem ajustar à página.",
                        "Dobre ao meio na vertical.",
                        "Dobre ao meio na horizontal, formando uma cruz.",
                        "Passe o vinco nas duas dobras antes de abrir.",
                ],
                reading: "A leitura segue em Z: esquerda para a direita, depois cima para baixo.",
        },
        "mini-zine": {
                sheet: "Uma folha A4, paisagem, oito páginas.",
                steps: [
                        "Imprima em A4, paisagem, sem ajustar à página.",
                        "Dobre ao meio na horizontal, pela linha tracejada, e desdobre.",
                        "Dobre nas duas linhas verticais tracejadas e desdobre.",
                        "Corte a linha contínua do meio da folha, entre as colunas do centro.",
                        "Dobre ao meio na horizontal e empurre as pontas para dentro.",
                ],
                reading: "O livrinho abre com a capa na frente; a última página fica no verso da capa.",
        },
        "saddle-stitch": {
                sheet: "Várias folhas A4, paisagem, dobradas na lombada.",
                steps: [
                        "Imprima em A4, paisagem, frente e verso, virando pela borda longa.",
                        "Empilhe as folhas na ordem em que saíram.",
                        "Dobre a pilha inteira ao meio, pela linha tracejada.",
                        "Grampeie duas vezes na dobra central.",
                ],
                reading: "Abre como revista: a capa é a primeira página e o miolo cresce de 4 em 4 páginas.",
        },
        trifold: {
                sheet: "Uma folha A4, paisagem, três painéis por face.",
                steps: [
                        "Imprima em A4, paisagem, frente e verso, virando pela borda longa.",
                        "Dobre a coluna da direita para dentro, sobre o painel do meio.",
                        "Dobre a coluna da esquerda por cima, cobrindo as duas.",
                ],
                reading: "Fechado, a capa fica na coluna da esquerda; abrindo, aparecem (2,3) e depois (4,5).",
        },
        "z-fold": {
                sheet: "Uma folha A4, paisagem, três painéis por face.",
                steps: [
                        "Imprima em A4, paisagem, frente e verso, virando pela borda longa.",
                        "Dobre a primeira coluna para a frente.",
                        "Dobre a terceira coluna para trás, formando um Z.",
                ],
                reading: "A leitura alterna de um lado e do outro: 1, depois (2,3), (4,5) e fecha em 6.",
        },
        accordion: {
                sheet: "Uma folha A4, paisagem, quatro tiras contínuas.",
                steps: [
                        "Imprima em A4, paisagem, frente e verso, virando pela borda longa.",
                        "Dobre em sanfona, alternando o sentido a cada coluna.",
                        "Não corte nada: a tira continua inteira.",
                ],
                reading: "O zine desdobra numa tira só: 1, (2,3), (4,5), (6,7) e o verso fecha em 8.",
        },
        gatefold: {
                sheet: "Uma folha A4, paisagem, quatro painéis por face.",
                steps: [
                        "Imprima em A4, paisagem, frente e verso, virando pela borda longa.",
                        "Dobre as duas colunas de fora para dentro, como portas.",
                        "As portas se encontram no centro, sobre o painel duplo.",
                ],
                reading: "Fechado mostra a capa na porta da direita; abrindo uma porta aparece (2,3), a outra (4,5).",
        },
        "folio-unico": {
                sheet: "Uma folha A4, retrato, duas páginas.",
                steps: [
                        "Imprima em A4, retrato, frente e verso, virando pela borda longa.",
                        "Não dobre: cada face é uma página.",
                ],
                reading: "Uma poesia de cada lado da mesma folha.",
        },
        "mini-zine-16": {
                sheet: "Uma folha A4, retrato, dezesseis páginas.",
                steps: [
                        "Imprima em A4, retrato, sem ajustar à página.",
                        "Dobre nas linhas verticais tracejadas e na horizontal do meio, e desdobre.",
                        "Corte as duas linhas contínuas que dividem a folha em quatro blocos.",
                        "Dobre cada bloco ao meio, formando quatro cadernos de 4 páginas.",
                        "Junte os cadernos na ordem 1 a 16 e grampeie na dobra de cada um.",
                ],
                reading: "Dois minizines de 8 páginas empilhados: o de cima leva 1 a 8, o de baixo, 9 a 16.",
        },
};

/** Instrucoes da dobra escolhida; o catalogo cobre todos os formatos. */
export function foldGuideFor(format: ZineFormat): FoldGuide {
        return GUIDES[format];
}
