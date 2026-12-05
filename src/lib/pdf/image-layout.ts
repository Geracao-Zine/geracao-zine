import type { PageImage } from "../../domain/image.ts";
import {
        hasDrawableSize,
        IMAGE_OFFSET_MAX,
        IMAGE_OFFSET_MIN,
        IMAGE_STRETCH_MAX,
        IMAGE_STRETCH_MIN,
} from "../../domain/image.ts";
import {
        IMAGE_BAND_RATIO,
        IMAGE_MAX_SCALE,
        IMAGE_MIN_SCALE,
        POEM_PAGE_NUMBER_BAND,
} from "./layout.ts";

/**
 * Retangulo de desenho da imagem, em pontos, medido a partir do canto superior
 * esquerdo do painel (mesma origem dos `PanelRun`, para preview e PDF
 * desenharem na mesma coordenada).
 */
export type ImageRect = {
        x: number;
        y: number;
        width: number;
        height: number;
};

/** Caixa util onde a imagem pode aparecer: o painel menos a margem de seguranca. */
export type ImageBox = {
        width: number;
        height: number;
};

function stretchOf(value: number | undefined): number {
        return Math.min(Math.max(value ?? 1, IMAGE_STRETCH_MIN), IMAGE_STRETCH_MAX);
}

function offsetOf(value: number | undefined): number {
        return Math.min(Math.max(value ?? 0, IMAGE_OFFSET_MIN), IMAGE_OFFSET_MAX);
}

/**
 * Caixa da faixa de imagem de uma pagina de poesia.
 *
 * A margem de seguranca encolhe os dois lados e o rodape, quando existe, come
 * altura antes da faixa. E a mesma conta de `layoutPanelElements`, para o aviso
 * de resolucao medir o tamanho que a imagem realmente tera no papel.
 */
export function imageBoxFor(
        width: number,
        height: number,
        inset = 0,
        pageNumbers = false
): ImageBox {
        const contentWidth = Math.max(1, width - inset * 2);
        const contentHeight = Math.max(1, height - inset * 2);
        const footer = pageNumbers ? POEM_PAGE_NUMBER_BAND : 0;

        return {
                width: contentWidth,
                height: Math.max(0, contentHeight - footer) * IMAGE_BAND_RATIO,
        };
}

/**
 * Encaixa a imagem cobrindo a caixa, para o fundo da capa.
 *
 * Diferente de `imageRect`, que deixa a imagem inteira visivel, aqui o fator e
 * o maior dos dois lados: a imagem preenche a caixa e o excedente fica para o
 * recorte. A proporcao natural continua intacta.
 */
export function coverImageRect(image: PageImage, box: ImageBox): ImageRect | null {
        if (!hasDrawableSize(image)) {
                return null;
        }

        const larguraCaixa = Math.max(0, box.width);
        const alturaCaixa = Math.max(0, box.height);

        if (larguraCaixa === 0 || alturaCaixa === 0) {
                return null;
        }

        const escala = Math.min(Math.max(image.scale, IMAGE_MIN_SCALE), IMAGE_MAX_SCALE);
        // O maior dos fatores faz a imagem cobrir a caixa; o excedente fica para
        // o recorte, sem alterar a proporcao natural.
        const fator = Math.max(
                larguraCaixa / image.naturalWidth,
                alturaCaixa / image.naturalHeight
        ) * escala;
        const width = image.naturalWidth * fator * stretchOf(image.stretchX);
        const height = image.naturalHeight * fator * stretchOf(image.stretchY);
        const sobraX = Math.max(0, width - larguraCaixa);
        const sobraY = Math.max(0, height - alturaCaixa);

        return {
                x: (larguraCaixa - width) / 2 + offsetOf(image.offsetX) * sobraX,
                y: (alturaCaixa - height) / 2 + offsetOf(image.offsetY) * sobraY,
                width,
                height,
        };
}

/**
 * Encaixa a imagem na caixa mantendo a proporcao, sem nunca esticar.
 *
 * `scale = 1` significa "cabe inteira na caixa": o lado maior encosta na borda.
 * Valores maiores ampliam simetricamente, e a imagem passa a ser recortada pela
 * caixa. E a base do redimensionamento com proporcao travada.
 */
export function imageRect(image: PageImage, box: ImageBox): ImageRect | null {
        if (!hasDrawableSize(image)) {
                return null;
        }

        const larguraCaixa = Math.max(0, box.width);
        const alturaCaixa = Math.max(0, box.height);

        if (larguraCaixa === 0 || alturaCaixa === 0) {
                return null;
        }

        // O menor dos dois fatores e o que faz a imagem caber inteira.
        const encaixe = Math.min(
                larguraCaixa / image.naturalWidth,
                alturaCaixa / image.naturalHeight
        );
        // O teto protege contra um `scale` absurdo vindo de JSON corrompido:
        // ampliar alem disso so gasta memoria com pixel que a impressao perde.
        const escala = Math.min(Math.max(image.scale, IMAGE_MIN_SCALE), IMAGE_MAX_SCALE);
        const fator = encaixe * escala;
        const width = image.naturalWidth * fator * stretchOf(image.stretchX);
        const height = image.naturalHeight * fator * stretchOf(image.stretchY);

        // Deslocamento em fracao da caixa: 0 centraliza, e o limite mantem a
        // imagem sempre cobrindo a caixa, sem abrir faixa branca. Quando a
        // imagem e menor que a caixa em um eixo, ela fica centrada nesse eixo:
        // diminuir a escala precisa encolher em volta do centro, nao do canto.
        const sobraX = Math.max(0, width - larguraCaixa);
        const sobraY = Math.max(0, height - alturaCaixa);
        const x = (larguraCaixa - width) / 2 + offsetOf(image.offsetX) * sobraX;
        const y = (alturaCaixa - height) / 2 + offsetOf(image.offsetY) * sobraY;

        return { x, y, width, height };
}

/**
 * Recorta o retangulo da imagem na caixa do painel.
 *
 * O PDF recorta com `clip`, e o preview com `clipPath`: os dois precisam do
 * mesmo retangulo, senao o que aparece na tela nao e o que sai na impressao.
 */
export function imageClip(rect: ImageRect, box: ImageBox): ImageRect {
        const x = Math.max(0, rect.x);
        const y = Math.max(0, rect.y);

        return {
                x,
                y,
                width: Math.min(box.width - x, rect.x + rect.width - x),
                height: Math.min(box.height - y, rect.y + rect.height - y),
        };
}
