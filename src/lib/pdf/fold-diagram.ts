import type { PDFFont, PDFPage } from "pdf-lib";
import type { ImpositionTemplate } from "./templates.ts";
import {
        FOLD_GUIDE_BODY_COLOR,
        FOLD_GUIDE_NOTE_COLOR,
        FOLD_GUIDE_SLOT_LABEL_SIZE,
        MARK_COLOR,
        MARK_THICKNESS,
} from "./layout.ts";

export type FoldDiagramOptions = {
        template: ImpositionTemplate;
        font: PDFFont;
        rgb: (r: number, g: number, b: number) => ReturnType<typeof import("pdf-lib").rgb>;
        degrees: (angle: number) => ReturnType<typeof import("pdf-lib").degrees>;
};

/** Pagina que cada slot mostra na face da frente, ou 0 para branco. */
function frontPages(template: ImpositionTemplate): number[] {
        if (template.sheetPlan) {
                return template.sheetPlan.pages;
        }

        if (template.spreadPlan) {
                return template.spreadPlan.front;
        }

        return template.slots.map((_, index) => index + 1);
}

/** Divisas de dobra e de corte, em pontos, no sistema da folha. */
function boundaries(template: ImpositionTemplate) {
        const coluna = (indice: number): number => {
                const slot = template.slots[indice];

                return slot.x + slot.width + template.gutter / 2;
        };
        const fileira = (indice: number): number => {
                const slot = template.slots[indice * template.columns];

                return slot.y + slot.height + template.gutter / 2;
        };
        const { foldColumns, cutColumns, foldRows, cutRows } = template.markPlan;

        return {
                foldsX: foldColumns.map(coluna),
                cutsX: cutColumns.map(coluna),
                foldsY: foldRows.map(fileira),
                cutsY: cutRows.map(fileira),
        };
}

/**
 * Desenha a folha em escala, com dobras tracejadas, cortes continuos e o
 * numero de cada pagina na face da frente.
 *
 * Os numeros girados sao os slots que a impressora vira de cabeca para baixo;
 * sao o sinal mais direto de que a folha tem um sentido certo de dobra.
 *
 * Devolve a altura ocupada, para o texto continuar logo abaixo.
 */
export function drawFoldDiagram(
        page: PDFPage,
        top: number,
        maxWidth: number,
        maxHeight: number,
        options: FoldDiagramOptions
): number {
        const { template, font, rgb, degrees } = options;
        const escala = Math.min(maxWidth / template.sheet.width, maxHeight / template.sheet.height);
        const largura = template.sheet.width * escala;
        const altura = template.sheet.height * escala;
        const esquerda = (page.getWidth() - largura) / 2;
        const base = top - altura;
        const x = (valor: number): number => esquerda + valor * escala;
        const y = (valor: number): number => base + valor * escala;
        const cinza = (valor: number) => rgb(valor, valor, valor);

        page.drawRectangle({
                x: esquerda,
                y: base,
                width: largura,
                height: altura,
                borderColor: cinza(MARK_COLOR),
                borderWidth: MARK_THICKNESS,
        });

        const { foldsX, cutsX, foldsY, cutsY } = boundaries(template);

        for (const linha of foldsX) {
                page.drawLine({
                        start: { x: x(linha), y: base },
                        end: { x: x(linha), y: base + altura },
                        thickness: MARK_THICKNESS,
                        color: cinza(MARK_COLOR),
                        dashArray: [4, 3],
                });
        }

        for (const linha of cutsX) {
                page.drawLine({
                        start: { x: x(linha), y: base },
                        end: { x: x(linha), y: base + altura },
                        thickness: MARK_THICKNESS,
                        color: cinza(MARK_COLOR),
                });
        }

        for (const linha of foldsY) {
                page.drawLine({
                        start: { x: esquerda, y: y(linha) },
                        end: { x: esquerda + largura, y: y(linha) },
                        thickness: MARK_THICKNESS,
                        color: cinza(MARK_COLOR),
                        dashArray: [4, 3],
                });
        }

        for (const linha of cutsY) {
                page.drawLine({
                        start: { x: esquerda, y: y(linha) },
                        end: { x: esquerda + largura, y: y(linha) },
                        thickness: MARK_THICKNESS,
                        color: cinza(MARK_COLOR),
                });
        }

        const paginas = frontPages(template);
        const girados = new Set(template.sheetPlan?.upsideDown ?? []);
        const tamanho = FOLD_GUIDE_SLOT_LABEL_SIZE;

        template.slots.forEach((slot, indice) => {
                const numero = paginas[indice];

                if (!numero) {
                        return;
                }

                const texto = String(numero);
                const centroX = x(slot.x + slot.width / 2);
                const centroY = y(slot.y + slot.height / 2);
                const girado = girados.has(indice);

                page.drawText(texto, {
                        x: centroX - font.widthOfTextAtSize(texto, tamanho) / 2,
                        y: centroY - tamanho * 0.35,
                        size: tamanho,
                        font,
                        color: cinza(girado ? FOLD_GUIDE_NOTE_COLOR : FOLD_GUIDE_BODY_COLOR),
                        rotate: girado ? degrees(180) : undefined,
                });
        });

        return altura;
}
