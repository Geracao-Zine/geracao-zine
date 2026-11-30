import type { PDFFont, PDFPage } from "pdf-lib";
import type { ZineFormat } from "../../domain/format.ts";
import { formatOption } from "../../domain/format.ts";
import type { PrintMode } from "../../domain/print.ts";
import { wrapText } from "../wrap-text.ts";
import { drawFoldDiagram } from "./fold-diagram.ts";
import { foldGuideFor } from "./fold-guide.ts";
import {
        FOLD_GUIDE_BODY_COLOR,
        FOLD_GUIDE_BODY_SIZE,
        FOLD_GUIDE_DIAGRAM_GAP,
        FOLD_GUIDE_DIAGRAM_MAX_HEIGHT,
        FOLD_GUIDE_GAP_AFTER_TITLE,
        FOLD_GUIDE_LABEL_SIZE,
        FOLD_GUIDE_LEGEND_SIZE,
        FOLD_GUIDE_LINE_HEIGHT,
        FOLD_GUIDE_MARGIN,
        FOLD_GUIDE_NOTE_COLOR,
        FOLD_GUIDE_STEP_INDENT,
        FOLD_GUIDE_TITLE_SIZE,
} from "./layout.ts";
import { templateFor } from "./templates.ts";

export type FoldGuideFonts = {
        regular: PDFFont;
        bold: PDFFont;
};

export type FoldGuideOptions = {
        format: ZineFormat;
        printMode: PrintMode;
        safetyMarginMm: number;
        marks: boolean;
        fonts: FoldGuideFonts;
        rgb: (r: number, g: number, b: number) => ReturnType<typeof import("pdf-lib").rgb>;
        degrees: (angle: number) => ReturnType<typeof import("pdf-lib").degrees>;
};

type Line = {
        text: string;
        size: number;
        /** Distancia do topo do bloco ate a linha de base. */
        baseline: number;
        bold: boolean;
        color: number;
        indent: number;
};

/** O que cada traço do diagrama significa, na linguagem de quem vai imprimir. */
function legend(template: ReturnType<typeof templateFor>): string {
        // Nas dobras de frente e verso o diagrama mostra so a frente; nas de
        // folha unica a folha inteira e impressa de uma vez.
        const inicio = template?.spreadPlan ? "Frente da folha" : "A folha";

        return `${inicio}: tracejado = dobra · contínuo = corte · número girado = página de cabeça para baixo`;
}

/**
 * Escreve a pagina de instrucoes de dobra e montagem.
 *
 * A pagina e sempre A4 retrato, qualquer que seja a dobra: acompanha o PDF
 * impresso e precisa caber numa folha comum. O topo mostra a folha em escala,
 * com as dobras, os cortes e o numero de cada pagina; abaixo vem o passo a
 * passo, quebrado por `wrapText` para nao vazar da margem.
 *
 * O bloco de texto e centralizado na altura livre, para a folha nao ficar com
 * um rodape vazio quando a dobra tem poucos passos.
 *
 * Devolve `false` quando o texto nao cabe; o chamador entao nao cria a pagina,
 * em vez de emitir uma folha com instrucao cortada no meio.
 */
export function drawFoldGuidePage(page: PDFPage, options: FoldGuideOptions): boolean {
        const guide = foldGuideFor(options.format);
        const label = formatOption(options.format)?.label ?? options.format;
        const template = templateFor(options.format);
        const contentWidth = page.getWidth() - FOLD_GUIDE_MARGIN * 2;
        const top = page.getHeight() - FOLD_GUIDE_MARGIN;
        const lines: Line[] = [];
        let cursor = 0;

        const fontFor = (bold: boolean): PDFFont =>
                bold ? options.fonts.bold : options.fonts.regular;

        const push = (
                text: string,
                size: number,
                bold: boolean,
                color: number,
                indent: number,
                gapBefore: number
        ): void => {
                cursor += gapBefore;

                for (const wrapped of wrapText(text, fontFor(bold), size, contentWidth - indent)) {
                        lines.push({ text: wrapped, size, baseline: cursor + size, bold, color, indent });
                        cursor += FOLD_GUIDE_LINE_HEIGHT;
                }
        };

        push("Como montar seu zine", FOLD_GUIDE_TITLE_SIZE, true, FOLD_GUIDE_BODY_COLOR, 0, 0);
        push(label, FOLD_GUIDE_LABEL_SIZE, false, FOLD_GUIDE_NOTE_COLOR, 0, 2);
        push(guide.sheet, FOLD_GUIDE_BODY_SIZE, false, FOLD_GUIDE_BODY_COLOR, 0, FOLD_GUIDE_GAP_AFTER_TITLE);

        guide.steps.forEach((step, index) => {
                push(
                        `${index + 1}. ${step}`,
                        FOLD_GUIDE_BODY_SIZE,
                        false,
                        FOLD_GUIDE_BODY_COLOR,
                        FOLD_GUIDE_STEP_INDENT,
                        4
                );
        });

        push("Depois de montado", FOLD_GUIDE_LABEL_SIZE, true, FOLD_GUIDE_BODY_COLOR, 0, FOLD_GUIDE_GAP_AFTER_TITLE);
        push(guide.reading, FOLD_GUIDE_BODY_SIZE, false, FOLD_GUIDE_BODY_COLOR, 0, 2);

        const impressao = [
                options.printMode === "duplex" ? "Frente e verso, virando pela borda longa." : "Só frente.",
                options.marks
                        ? "As marcas tracejadas são dobras; as contínuas, cortes."
                        : "Impressão sem marcas de corte e dobra.",
                options.safetyMarginMm > 0
                        ? `Mantenha ${options.safetyMarginMm} mm de margem longe das dobras e dos cortes.`
                        : "Sem margem de segurança configurada.",
        ].join(" ");

        push("Na hora de imprimir", FOLD_GUIDE_LABEL_SIZE, true, FOLD_GUIDE_BODY_COLOR, 0, FOLD_GUIDE_GAP_AFTER_TITLE);
        push(impressao, FOLD_GUIDE_BODY_SIZE, false, FOLD_GUIDE_NOTE_COLOR, 0, 2);

        let diagramHeight = 0;

        if (template) {
                diagramHeight = drawFoldDiagram(page, top, contentWidth, FOLD_GUIDE_DIAGRAM_MAX_HEIGHT, {
                        template,
                        font: options.fonts.regular,
                        rgb: options.rgb,
                        degrees: options.degrees,
                });

                // Sem a legenda, o tracejado e o corte continuo viram a mesma
                // linha cinza na fotocopia.
                page.drawText(legend(template), {
                        x: FOLD_GUIDE_MARGIN,
                        y: top - diagramHeight - FOLD_GUIDE_DIAGRAM_GAP / 2,
                        size: FOLD_GUIDE_LEGEND_SIZE,
                        font: options.fonts.regular,
                        color: options.rgb(FOLD_GUIDE_NOTE_COLOR, FOLD_GUIDE_NOTE_COLOR, FOLD_GUIDE_NOTE_COLOR),
                });
        }

        const topoDoTexto = top - diagramHeight - (diagramHeight > 0 ? FOLD_GUIDE_DIAGRAM_GAP : 0);
        const alturaLivre = topoDoTexto - FOLD_GUIDE_MARGIN;

        if (cursor > alturaLivre) {
                return false;
        }

        const deslocamento = (alturaLivre - cursor) / 2;

        for (const line of lines) {
                page.drawText(line.text, {
                        x: FOLD_GUIDE_MARGIN + line.indent,
                        y: topoDoTexto - deslocamento - line.baseline,
                        size: line.size,
                        font: fontFor(line.bold),
                        color: options.rgb(line.color, line.color, line.color),
                });
        }

        return true;
}
