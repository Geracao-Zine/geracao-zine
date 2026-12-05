import { fontById } from "../fonts.ts";
import { hexToRgb } from "../../domain/page-color.ts";
import { qrUrlFrom } from "../../domain/qr-block.ts";
import { embedZineFonts } from "./fonts.ts";
import { effectivePrintMode, imposeZine } from "./imposition.ts";
import type { ImposedFace, ImposedSheet } from "./imposition.ts";
import type { PDFDict, PDFDocument, PDFImage, PDFPage, PDFRawStream } from "pdf-lib";
import {
        A4_PORTRAIT,
        MARK_COLOR,
        MARK_DASH_ARRAY,
        MARK_LENGTH,
        MARK_LENGTH_RATIO,
        MARK_OFFSET,
        MARK_OFFSET_RATIO,
        MARK_THICKNESS,
        mmToPt,
} from "./layout.ts";
import { markLines } from "./marks.ts";
import { layoutCoverPanel } from "./panel.ts";
import type { PanelFonts, PanelLayout } from "./panel.ts";
import { panelDrawables } from "./panel-render.ts";
import { shapePoints } from "../shape-geometry.ts";
import type { PanelTextDrawable } from "./panel-render.ts";
import { panelFontsFrom } from "./panel-fonts.ts";
import { panelSize, templateFor } from "./templates.ts";
import { drawFoldGuidePage } from "./fold-guide-page.ts";
import type { ImpositionTemplate } from "./templates.ts";
import type { PageImage } from "../../domain/image.ts";
import type { ZinePdfInput } from "./types.ts";
import { drawPanelImage } from "./image-draw.ts";
import type { ImageOperators } from "./image-draw.ts";

type Rgb = (r: number, g: number, b: number) => ReturnType<typeof import("pdf-lib").rgb>;

/**
 * Anexa um atalho de link para cada QR code do zine.
 *
 * O PDF digital nao carrega o arquivo original, mas o atalho abre o mesmo
 * destino do QR code no leitor de PDF. O nome e curto e unico para o painel de
 * anexos nao repetir links iguais.
 */
async function attachQrLinks(pdfDoc: PDFDocument, input: ZinePdfInput): Promise<void> {
        const vistos = new Set<string>();
        let indice = 0;

        for (const poem of input.poems) {
                for (const block of poem.qrBlocks ?? []) {
                        const url = qrUrlFrom(block.url);

                        if (!url || vistos.has(url)) {
                                continue;
                        }

                        vistos.add(url);
                        indice += 1;

                        const rotulo = block.label.trim() || `Link ${indice}`;
                        const conteudo = `[InternetShortcut]\r\nURL=${url}\r\n`;

                        await pdfDoc.attach(
                                new TextEncoder().encode(conteudo),
                                `link-${indice}.url`,
                                {
                                        mimeType: "application/internet-shortcut",
                                        description: rotulo,
                                }
                        );
                }
        }
}

/**
 * Gera o PDF do zine.
 *
 * A capa e sempre a pagina 1 do zine: entra na imposicao como os demais
 * paineis, entao ocupa o primeiro slot da dobra escolhida em vez de sair numa
 * folha separada. No duplex o verso continua espelhado a partir da frente.
 */
export async function generateZinePdf(input: ZinePdfInput): Promise<Uint8Array> {
        const template = templateFor(input.format);

        if (!template) {
                throw new Error(`dobra sem imposicao implementada: ${input.format}`);
        }

        // pdf-lib e fontkit entram so aqui: nada disso vai para o bundle inicial.
        const [
                {
                        PDFDocument,
                        PDFHexString,
                        PDFName,
                        StandardFonts,
                        clip,
                        closePath,
                        degrees,
                        endPath,
                        lineTo,
                        moveTo,
                        popGraphicsState,
                        pushGraphicsState,
                        rgb,
                        rotateRadians,
                        translate,
                },
                fontkit,
        ] = await Promise.all([
                import("pdf-lib"),
                import("@pdf-lib/fontkit").then((mod) => mod.default),
        ]);

        const imageOperators = {
                pushGraphicsState,
                popGraphicsState,
                moveTo,
                lineTo,
                closePath,
                clip,
                endPath,
                translate,
                rotateRadians,
        };

        const pdfDoc = await PDFDocument.create();
        pdfDoc.registerFontkit(fontkit);
        await attachQrLinks(pdfDoc, input);

        const standard = {
                regular: StandardFonts.Helvetica,
                bold: StandardFonts.HelveticaBold,
                italic: StandardFonts.HelveticaOblique,
        };

        const titleFonts = await embedZineFonts(pdfDoc, fontById(input.titleFont), standard);
        const authorFonts = await embedZineFonts(pdfDoc, fontById(input.authorFont), standard);

        const { width, height } = template.sheet;
        const fonts = panelFontsFrom(titleFonts);
        // O autor da capa usa a fonte escolhida para ele, nao a do titulo.
        const coverFonts: PanelFonts = { ...fonts, subtitle: authorFonts.regular };
        const mode = effectivePrintMode(template, input.printMode);
        const inset = mmToPt(input.safetyMarginMm ?? 0);
        const cover = coverPanel(template, input, coverFonts, inset, input.coverImage ?? null);
        const sheets = imposeZine({
                template,
                poems: input.poems,
                fonts,
                mode,
                cover,
                inset,
                pageNumbers: input.pageNumbers ?? false,
        });
        const fontsFor = (layout: PanelLayout): PanelFonts =>
                layout === cover ? coverFonts : fonts;
        const altPorAsset = new Map<string, string>();
        const registrarAlt = (image: PageImage | null | undefined): void => {
                const alt = image?.alt?.trim();

                if (image && alt) {
                        altPorAsset.set(image.assetId, alt);
                }
        };

        registrarAlt(input.coverImage);
        input.poems.forEach((poem) => {
                registrarAlt(poem.image);
                (poem.imageBlocks ?? []).forEach((block) => registrarAlt(block));
        });

        const images = await embedImages(
                pdfDoc,
                sheets,
                input.images,
                { PDFHexString, PDFName },
                altPorAsset
        );

        for (const sheet of sheets) {
                const front = pdfDoc.addPage([width, height]);
                drawFace(front, sheet.front, fontsFor, rgb, degrees, images, imageOperators);

                if (input.marks) {
                        drawMarks(front, template, rgb);
                }

                if (sheet.back) {
                        const back = pdfDoc.addPage([width, height]);
                        drawFace(back, sheet.back, fontsFor, rgb, degrees, images, imageOperators);

                        if (input.marks) {
                                drawMarks(back, template, rgb);
                        }
                }
        }

        // O duplex le a pilha em pares: com numero impar de paginas a ultima
        // frente ficaria sozinha e receberia a proxima folha no verso.
        if (mode === "duplex" && pdfDoc.getPageCount() % 2 === 1) {
                pdfDoc.addPage([width, height]);
        }

        // A folha de instrucoes vem depois do pareamento de proposito: ela e
        // lida na tela ou impressa a parte, e se entrasse antes desfaria o par
        // do duplex. Tambem fica fora do catalogo de dobras, sempre em A4
        // retrato.
        if (input.foldGuide) {
                const guidePage = pdfDoc.addPage([A4_PORTRAIT.width, A4_PORTRAIT.height]);

                if (
                        !drawFoldGuidePage(guidePage, {
                                format: input.format,
                                printMode: mode,
                                safetyMarginMm: input.safetyMarginMm ?? 0,
                                marks: input.marks ?? false,
                                fonts: { regular: titleFonts.regular, bold: titleFonts.bold },
                                rgb,
                                degrees,
                        })
                ) {
                        pdfDoc.removePage(pdfDoc.getPageCount() - 1);
                }
        }

        return pdfDoc.save();
}

type AltObjects = Pick<typeof import("pdf-lib"), "PDFHexString" | "PDFName">;

/**
 * Embute uma vez cada imagem usada nas faces.
 *
 * A mesma imagem pode aparecer em mais de um painel depois da imposicao
 * (frente e verso, minizine), e o `pdf-lib` cobraria o custo de embutir de
 * novo a cada chamada. Sem os bytes — o caso de uma pagina recarregada — a
 * imagem e simplesmente ignorada.
 */
async function embedImages(
        pdfDoc: PDFDocument,
        sheets: ImposedSheet[],
        bytes: ReadonlyMap<string, Uint8Array> | undefined,
        altObjects: AltObjects,
        altPorAsset: ReadonlyMap<string, string>
): Promise<Map<string, PDFImage>> {
        const embedded = new Map<string, PDFImage>();

        if (!bytes) {
                return embedded;
        }

        const usados = new Set<string>();

        for (const sheet of sheets) {
                for (const face of [sheet.front, sheet.back]) {
                        for (const layout of face?.layouts ?? []) {
                                if (!layout) {
                                        continue;
                                }
                                for (const item of panelDrawables(layout)) {
                                        if (item.kind === "image") {
                                                usados.add(item.assetId);
                                        }
                                }
                        }
                }
        }

        for (const assetId of usados) {
                const data = bytes.get(assetId);

                if (!data) {
                        continue;
                }

                const image = await embedOne(pdfDoc, data);
                const alt = altPorAsset.get(assetId);

                if (alt) {
                        await image.embed();

                        const stream = pdfDoc.context.lookup(image.ref) as unknown as PDFRawStream;
                        const dict = stream.dict as PDFDict;

                        dict.set(altObjects.PDFName.of("Alt"), altObjects.PDFHexString.fromText(alt));
                }

                embedded.set(assetId, image);
        }

        return embedded;
}

/** PNG e JPEG sao os formatos que o `pdf-lib` embute sem conversao. */
async function embedOne(pdfDoc: PDFDocument, data: Uint8Array): Promise<PDFImage> {
        // O formato vem dos bytes, nao do nome do arquivo nem do MIME informado:
        // um arquivo renomeado nao pode virar erro na hora de imprimir.
        if (data[0] === 0x89 && data[1] === 0x50) {
                return pdfDoc.embedPng(data);
        }

        return pdfDoc.embedJpg(data);
}

/** Capa diagramada num painel, no lugar da pagina 1 da dobra. */
function coverPanel(
        template: ImpositionTemplate,
        input: ZinePdfInput,
        fonts: PanelFonts,
        inset: number,
        image: PageImage | null
): PanelLayout {
        const panel = panelSize(template);

        return layoutCoverPanel(
                {
                        title: input.coverTitle,
                        subtitle: input.authorName,
                        date: input.date,
                        body: "",
                        background: input.background,
                },
                fonts,
                panel.height,
                panel.width,
                inset,
                image
        );
}

/**
 * Desenha uma face: cada painel no seu slot, na ordem de leitura.
 *
 * O painel do minizine na fileira de baixo sai girado 180 graus, porque a folha
 * gira meia volta ao ser dobrada. Girar em torno do centro do slot mantem o
 * conteudo dentro do painel e faz o texto aparecer em pe para o leitor.
 */
function drawFace(
        page: PDFPage,
        face: ImposedFace,
        fontsFor: (layout: PanelLayout) => PanelFonts,
        rgb: Rgb,
        degrees: (angle: number) => ReturnType<typeof import("pdf-lib").degrees>,
        images: ReadonlyMap<string, PDFImage>,
        imageOperators: ImageOperators
): void {
        face.layouts.forEach((layout, index) => {
                if (!layout) {
                        return;
                }

                const fonts = fontsFor(layout);
                const slot = face.slots[index];
                const angle = face.rotations[index] ?? 0;
                const rotated = angle !== 0;
                const centerX = slot.x + slot.width / 2;
                const centerY = slot.y + slot.height / 2;
                const inset = layout.inset ?? 0;
                // A ordem das somas preserva os mesmos pontos do contrato antigo
                // para os paineis diagramados pelo motor.
                const pageX = (x: number) => slot.x + inset + (x - inset);
                const pageY = (y: number) => slot.y + slot.height - inset - (y - inset);
                const place = (x: number, y: number) =>
                        rotated ? { x: 2 * centerX - x, y: 2 * centerY - y } : { x, y };
                const drawPanelRect = (
                        rect: { x: number; y: number; width: number; height: number },
                        color: ReturnType<typeof rgb>
                ): void => {
                        if (!rotated) {
                                page.drawRectangle({
                                        x: pageX(rect.x),
                                        y: pageY(rect.y + rect.height),
                                        width: rect.width,
                                        height: rect.height,
                                        color,
                                });

                                return;
                        }

                        const center = place(
                                pageX(rect.x + rect.width / 2),
                                pageY(rect.y + rect.height / 2)
                        );
                        const radians = (angle * Math.PI) / 180;
                        const x =
                                center.x -
                                ((rect.width / 2) * Math.cos(radians) -
                                        (rect.height / 2) * Math.sin(radians));
                        const y =
                                center.y -
                                ((rect.width / 2) * Math.sin(radians) +
                                        (rect.height / 2) * Math.cos(radians));

                        page.drawRectangle({
                                x,
                                y,
                                width: rect.width,
                                height: rect.height,
                                color,
                                rotate: degrees(angle),
                        });
                };
                const drawOverlay = (): void => {
                        if (!layout.overlay) {
                                return;
                        }

                        page.drawRectangle({
                                x: slot.x,
                                y: slot.y,
                                width: slot.width,
                                height: slot.height,
                                color: rgb(
                                        layout.overlay.color,
                                        layout.overlay.color,
                                        layout.overlay.color
                                ),
                                opacity: layout.overlay.opacity,
                        });
                };

                // O fundo cobre o painel inteiro, inclusive a margem de seguranca:
                // a cor e do papel, nao da area de texto. Desenhar antes dos
                // elementos mantem texto, formas e imagem por cima.
                if (layout.background) {
                        const { r, g, b } = hexToRgb(layout.background);

                        page.drawRectangle({
                                x: slot.x,
                                y: slot.y,
                                width: slot.width,
                                height: slot.height,
                                color: rgb(r, g, b),
                        });
                }

                let overlayPending = Boolean(layout.overlay);

                for (const item of panelDrawables(layout)) {
                        // O veu da capa fica entre a foto e o texto, nunca por cima
                        // do texto: por isso ele entra depois do primeiro desenho de
                        // imagem e antes do primeiro elemento que nao e imagem.
                        if (overlayPending && item.kind !== "image") {
                                drawOverlay();
                                overlayPending = false;
                        }

                        if (item.kind === "qr") {
                                drawPanelRect(
                                        { x: item.x, y: item.y, width: item.width, height: item.height },
                                        rgb(1, 1, 1)
                                );

                                for (const run of item.runs) {
                                        drawPanelRect(run, rgb(0, 0, 0));
                                }

                                if (item.label) {
                                        const font = fonts.body;
                                        let size = item.labelSize;
                                        let textWidth = font.widthOfTextAtSize(item.label, size);

                                        if (textWidth > item.width) {
                                                size = Math.max(5, (size * item.width) / textWidth);
                                                textWidth = font.widthOfTextAtSize(item.label, size);
                                        }

                                        const label = place(
                                                pageX(item.labelX - textWidth / 2),
                                                pageY(item.labelY)
                                        );

                                        page.drawText(item.label, {
                                                ...label,
                                                size,
                                                font,
                                                color: rgb(
                                                        item.labelColor,
                                                        item.labelColor,
                                                        item.labelColor
                                                ),
                                                ...(rotated ? { rotate: degrees(angle) } : {}),
                                        });
                                }

                                continue;
                        }

                        if (item.kind === "image") {
                                const embedded = images.get(item.assetId);

                                if (!embedded) {
                                        continue;
                                }

                                drawPanelImage(
                                        page,
                                        embedded,
                                        item.fullBleed
                                                ? {
                                                        x: item.x,
                                                        y: item.y,
                                                        width: item.width,
                                                        height: item.height,
                                                }
                                                : {
                                                        x: item.x - inset,
                                                        y: item.y - inset,
                                                        width: item.width,
                                                        height: item.height,
                                                },
                                        { width: item.clipWidth, height: item.clipHeight },
                                        item.fullBleed ? slot.x : slot.x + inset,
                                        item.fullBleed ? slot.y + slot.height : slot.y + slot.height - inset,
                                        imageOperators,
                                        angle
                                );
                                continue;
                        }

                        if (item.kind === "shape") {
                                const points = shapePoints(item.shape, {
                                        x: item.x,
                                        y: item.y,
                                        width: item.width,
                                        height: item.height,
                                });

                                for (let index = 1; index < points.length; index += 1) {
                                        const start = points[index - 1];
                                        const end = points[index];

                                        page.drawLine({
                                                start: place(pageX(start.x), pageY(start.y)),
                                                end: place(pageX(end.x), pageY(end.y)),
                                                thickness: item.thickness,
                                                color: rgb(item.color, item.color, item.color),
                                        });
                                }

                                continue;
                        }

                        if (item.kind === "rule") {
                                const y = pageY(item.y1);

                                page.drawLine({
                                        start: place(pageX(item.x1), y),
                                        end: place(pageX(item.x2), y),
                                        thickness: item.thickness,
                                        color: rgb(item.color, item.color, item.color),
                                });
                                continue;
                        }

                        page.drawText(item.text, {
                                ...place(pageX(item.x), pageY(item.y)),
                                size: item.size,
                                font: fontOf(item, fonts),
                                color: rgb(item.color, item.color, item.color),
                                ...(rotated ? { rotate: degrees(angle) } : {}),
                        });
                }

                if (overlayPending) {
                        drawOverlay();
                }
        });
}

/**
 * Desenha as marcas de corte e dobra nas bordas da folha.
 *
 * As marcas ficam fora dos paineis: os cantos ganham um L discreto e cada dobra
 * ou corte vira um risco curto na borda, tracejado para dobra e continuo para
 * corte. Desenhar dos dois lados mantem o alinhamento depois de virar a folha.
 */
export function drawMarks(page: PDFPage, template: ImpositionTemplate, rgb: Rgb): void {
        const { width, height } = template.sheet;
        const color = rgb(MARK_COLOR, MARK_COLOR, MARK_COLOR);
        const offset = Math.min(MARK_OFFSET, template.margin * MARK_OFFSET_RATIO);
        const length = Math.min(MARK_LENGTH, template.margin * MARK_LENGTH_RATIO);
        const corners = [
                { x: offset, y: height - offset, dx: 1, dy: -1 },
                { x: width - offset, y: height - offset, dx: -1, dy: -1 },
                { x: offset, y: offset, dx: 1, dy: 1 },
                { x: width - offset, y: offset, dx: -1, dy: 1 },
        ];

        for (const corner of corners) {
                page.drawLine({
                        start: { x: corner.x, y: corner.y },
                        end: { x: corner.x + corner.dx * length, y: corner.y },
                        thickness: MARK_THICKNESS,
                        color,
                });
                page.drawLine({
                        start: { x: corner.x, y: corner.y },
                        end: { x: corner.x, y: corner.y + corner.dy * length },
                        thickness: MARK_THICKNESS,
                        color,
                });
        }

        for (const line of markLines(template)) {
                const dashArray = line.kind === "fold" ? MARK_DASH_ARRAY : undefined;
                const style = {
                        thickness: MARK_THICKNESS,
                        color,
                        ...(dashArray ? { dashArray } : {}),
                };

                if (line.axis === "vertical") {
                        page.drawLine({
                                ...style,
                                start: { x: line.at, y: height },
                                end: { x: line.at, y: height - MARK_LENGTH },
                        });
                        page.drawLine({
                                ...style,
                                start: { x: line.at, y: 0 },
                                end: { x: line.at, y: MARK_LENGTH },
                        });
                } else {
                        page.drawLine({
                                ...style,
                                start: { x: 0, y: line.at },
                                end: { x: MARK_LENGTH, y: line.at },
                        });
                        page.drawLine({
                                ...style,
                                start: { x: width, y: line.at },
                                end: { x: width - MARK_LENGTH, y: line.at },
                        });
                }
        }
}

function fontOf(item: PanelTextDrawable, fonts: PanelFonts): PanelFonts["body"] {
        if (item.role === "title") {
                return fonts.title;
        }

        if (item.role === "body") {
                return fonts.body;
        }

        // `page-number` usa a mesma face com que `withPageNumber` mediu a
        // centralizacao; trocar aqui desalinha o numero no papel.
        return item.role === "date" || item.role === "label" || item.role === "page-number"
                ? fonts.date
                : fonts.subtitle;
}
