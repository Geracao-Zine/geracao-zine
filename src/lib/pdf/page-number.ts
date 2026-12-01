import type { PDFFont } from "pdf-lib";
import type { PanelLayout, PanelTextElement } from "./panel-elements.ts";
import { orderedPanelElements } from "./panel-elements.ts";
import {
        POEM_PAGE_NUMBER_COLOR,
        POEM_PAGE_NUMBER_GAP,
        POEM_PAGE_NUMBER_SIZE,
} from "./layout.ts";

/**
 * Escreve o numero da pagina na faixa que `layoutPanelElements` reservou.
 *
 * O layout nao sabe o numero: ele so abre o espaco, porque o indice depende da
 * ordem de leitura do zine inteiro, e nao de um painel isolado. Quem sabe o
 * indice e a imposicao, e o preview chega ao mesmo numero pela mesma conta.
 *
 * Vira um elemento de texto, e nao um desenho avulso, para o painel girado (a
 * fileira de cabeca para baixo do minizine) girar o numero junto com o resto.
 *
 * Devolve o layout recebido quando ele nao reservou faixa.
 */
export function withPageNumber(layout: PanelLayout, page: number, font: PDFFont): PanelLayout {
        const band = layout.pageNumbers;

        if (!band) {
                return layout;
        }

        const inset = layout.inset ?? 0;
        const usable = Math.max(1, layout.width - inset * 2);
        const text = String(page);
        // Centrado na largura util: a faixa e toda do numero, entao o meio dela
        // e onde o olho procura. A medida usa a mesma face que desenha.
        const x = inset + (usable - font.widthOfTextAtSize(text, POEM_PAGE_NUMBER_SIZE)) / 2;
        const top = layout.height - inset - band;
        const z =
                orderedPanelElements(layout).reduce(
                        (max, element) => Math.max(max, element.z),
                        -1
                ) + 1;
        const element: PanelTextElement = {
                type: "text",
                rect: { x: inset, y: top, width: usable, height: band },
                content: {
                        role: "page-number",
                        size: POEM_PAGE_NUMBER_SIZE,
                        color: POEM_PAGE_NUMBER_COLOR,
                        align: "center",
                        lines: [
                                {
                                        text,
                                        x,
                                        baseline: top + POEM_PAGE_NUMBER_GAP + POEM_PAGE_NUMBER_SIZE,
                                },
                        ],
                },
                z,
                // Posicao derivada da faixa: arrastar nao teria onde ser salvo e
                // dessincronizaria do numero que o PDF escreve.
                locked: true,
        };

        return { ...layout, elements: [...layout.elements, element] };
}
