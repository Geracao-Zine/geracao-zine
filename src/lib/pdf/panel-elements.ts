/**
 * Representacao de um painel como elementos posicionados.
 *
 * As coordenadas sao absolutas dentro do painel: a origem fica no canto
 * superior esquerdo e y cresce para baixo, a mesma convencao do preview. O
 * layout algoritmico produz esta representacao; o preview e o PDF continuam
 * consumindo `PanelPageLayout`, que e derivado dela.
 */

import type { ShapeKind } from "../../domain/shape-block.ts";
import type { FontId } from "../fonts.ts";

export type PanelRole = "title" | "subtitle" | "date" | "body" | "label" | "page-number";

export type TextAlign = "left" | "center" | "right";

export type PanelRect = {
        x: number;
        y: number;
        width: number;
        height: number;
};

/** Uma linha de texto posicionada pela esquerda e pela linha de base. */
export type PanelTextLine = {
        text: string;
        /** Coordenada absoluta da esquerda da linha dentro do painel. */
        x: number;
        /** Coordenada absoluta da linha de base, medida a partir do topo do painel. */
        baseline: number;
};

export type PanelTextContent = {
        role: PanelRole;
        size: number;
        color: number;
        align: TextAlign;
        /** Fonte do bloco; ausente no layout algoritmico, que resolve pelo papel. */
        font?: FontId;
        lines: PanelTextLine[];
};

export type PanelRuleContent = {
        color: number;
        thickness: number;
};

export type PanelTextElement = {
        type: "text";
        /** Origem opcional no modelo de blocos; o desenho ignora. */
        id?: string;
        rect: PanelRect;
        content: PanelTextContent;
        /** Elemento travado nao pode ser movido pelo canvas. */
        locked?: boolean;
        /** Ordem de empilhamento: valores menores sao desenhados primeiro. */
        z: number;
};

export type PanelRuleElement = {
        type: "rule";
        id?: string;
        rect: PanelRect;
        content: PanelRuleContent;
        /** Elemento travado nao pode ser movido pelo canvas. */
        locked?: boolean;
        /** Ordem de empilhamento: valores menores sao desenhados primeiro. */
        z: number;
};

export type PanelShapeContent = {
        color: number;
        thickness: number;
};

export type PanelShapeElement = {
        type: "shape";
        /** Origem no modelo de formas; o canvas usa para devolver a geometria. */
        id?: string;
        shape: ShapeKind;
        rect: PanelRect;
        content: PanelShapeContent;
        /** Elemento travado nao pode ser movido pelo canvas. */
        locked?: boolean;
        /** Ordem de empilhamento: valores menores sao desenhados primeiro. */
        z: number;
};

export type PanelImageElement = {
        type: "image";
        id?: string;
        rect: PanelRect;
        /** Faixa reservada no topo do painel: o desenho nunca passa daqui. */
        clip: PanelRect;
        /**
         * Imagem de fundo da capa: ignora a margem de seguranca e cobre o painel
         * inteiro, em vez de ocupar a faixa reservada das paginas de poesia.
         */
        fullBleed?: boolean;
        content: { assetId: string };
        /** Elemento travado nao pode ser movido pelo canvas. */
        locked?: boolean;
        /** Ordem de empilhamento: valores menores sao desenhados primeiro. */
        z: number;
};

export type PanelQrContent = {
        /** Link publico que o QR code abre. */
        value: string;
        /** Texto curto abaixo do QR code. */
        label: string;
        /** Quadrado do QR code dentro do elemento. */
        qr: PanelRect;
};

export type PanelQrElement = {
        type: "qr";
        id?: string;
        /** Caixa inteira do bloco, incluindo o rotulo. */
        rect: PanelRect;
        content: PanelQrContent;
        /** Elemento travado nao pode ser movido pelo canvas. */
        locked?: boolean;
        /** Ordem de empilhamento: valores menores sao desenhados primeiro. */
        z: number;
};

export type PanelElement =
        | PanelTextElement
        | PanelRuleElement
        | PanelShapeElement
        | PanelImageElement
        | PanelQrElement;

export type PanelLayout = {
        width: number;
        height: number;
        /** Cor de fundo em hexadecimal; ausente mantem o papel branco. */
        background?: string;
        /** Margem de seguranca aplicada aos elementos; ausente equivale a zero. */
        inset?: number;
        /**
         * Veu desenhado entre a imagem de fundo e o texto da capa. A cor e o canal
         * de cinza (0..1); a opacidade fica em `opacity`.
         */
        overlay?: { color: number; opacity: number };
        /**
         * Altura da faixa reservada no pe para o numero da pagina.
         *
         * O layout abre o espaco, mas nao escreve o numero: o indice depende da
         * ordem de leitura do zine inteiro, que so a imposicao conhece. Quem
         * preenche e `withPageNumber`. Ausente e painel sem rodape.
         */
        pageNumbers?: number;
        elements: PanelElement[];
};

/** Elementos na ordem de empilhamento: menores desenhados primeiro. */
export function orderedPanelElements(layout: PanelLayout): PanelElement[] {
        return [...layout.elements].sort((a, b) => a.z - b.z);
}
