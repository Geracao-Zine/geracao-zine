import type { PageFields } from "../../domain/page.ts";
import type { TextBlock } from "../../domain/text-block.ts";
import type { ZineFormat } from "../../domain/format.ts";
import type { FontId } from "../fonts.ts";
import { DEFAULT_FONT_ID } from "../fonts.ts";
import type { PanelFonts } from "./panel.ts";
import { layoutPanelElements } from "./panel.ts";
import type { PanelTextElement } from "./panel-elements.ts";
import { panelSize, templateFor } from "./templates.ts";

/**
 * Texto de referencia para as dobras em que o campo ainda esta vazio.
 *
 * O template precisa de alguma medida para reservar a faixa do titulo, do
 * subtitulo e da data. O texto do autor substitui esse exemplo depois; o que
 * fica e a geometria que o layout algoritmico usaria.
 */
const TEXTO_DE_EXEMPLO: PageFields = {
        title: "Título",
        subtitle: "Subtítulo",
        date: "00/00/0000",
        body: "Texto",
};

export type TemplateInicial = {
        /** Blocos prontos para edicao, com as posicoes do layout algoritmico. */
        blocks: TextBlock[];
        /** Paginas que o texto atual ocuparia no layout algoritmico. */
        pageCount: number;
};

type TemplateInicialOptions = {
        /** Margem de seguranca ja convertida para pontos. */
        inset?: number;
        /** Reserva a faixa do numero de pagina, como o PDF faz. */
        pageNumbers?: boolean;
        /** Fonte usada pelos blocos; precisa ser a mesma medida em `fonts`. */
        font?: FontId;
};

function fieldFor(role: PanelTextElement["content"]["role"], page: PageFields): string {
        if (role === "title") {
                return page.title;
        }

        if (role === "subtitle") {
                return page.subtitle;
        }

        if (role === "date") {
                return page.date;
        }

        return page.body;
}

function textoParaMedir(page: PageFields): PageFields {
        return {
                title: page.title.trim() ? page.title : TEXTO_DE_EXEMPLO.title,
                subtitle: page.subtitle.trim() ? page.subtitle : TEXTO_DE_EXEMPLO.subtitle,
                date: page.date.trim() ? page.date : TEXTO_DE_EXEMPLO.date,
                body: page.body.trim() ? page.body : TEXTO_DE_EXEMPLO.body,
        };
}

/**
 * Congela o layout algoritmico da dobra em blocos editaveis.
 *
 * Cada dobra usa o tamanho de painel do seu template de imposicao, entao o
 * exemplo acompanha a proporcao do painel sem duplicar medidas. Campos vazios
 * ainda ganham um bloco, para o autor ter onde escrever.
 */
export function templateInicialFor(
        format: ZineFormat,
        page: PageFields,
        fonts: PanelFonts,
        options: TemplateInicialOptions = {}
): TemplateInicial | null {
        const template = templateFor(format);

        if (!template) {
                return null;
        }

        const { width, height } = panelSize(template);
        const layouts = layoutPanelElements(
                textoParaMedir(page),
                fonts,
                height,
                width,
                options.inset ?? 0,
                null,
                options.pageNumbers ?? false
        );
        const [first] = layouts;

        if (!first) {
                return { blocks: [], pageCount: 0 };
        }

        const corpo = first.elements.find(
                (element): element is PanelTextElement =>
                        element.type === "text" && element.content.role === "body"
        );

        // Sem uma linha inteira de corpo nao ha template util: o cabecalho e o
        // rodape ja consumiram a altura do painel.
        if (!corpo || corpo.rect.height < corpo.content.size) {
                return { blocks: [], pageCount: layouts.length };
        }

        const blocks: TextBlock[] = [];
        const font = options.font ?? DEFAULT_FONT_ID;

        for (const element of first.elements) {
                if (element.type !== "text") {
                        continue;
                }

                const role = element.content.role;

                if (role !== "title" && role !== "subtitle" && role !== "date" && role !== "body") {
                        continue;
                }

                blocks.push({
                        id: `template-${role}`,
                        kind: role === "title" ? "title" : "text",
                        text: fieldFor(role, page),
                        x: element.rect.x,
                        y: element.rect.y,
                        width: element.rect.width,
                        height: element.rect.height,
                        font,
                        size: element.content.size,
                        color: element.content.color,
                        align: element.content.align,
                        z: blocks.length,
                        locked: false,
                });
        }

        return { blocks, pageCount: layouts.length };
}
