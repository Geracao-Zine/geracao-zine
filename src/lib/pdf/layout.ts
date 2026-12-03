// Medidas de diagramacao em pontos tipograficos (1 pt = 1/72 pol).
// A4 retrato = 210 x 297 mm = 595 x 842 pt. Paisagem inverte os lados.
export const A4_PORTRAIT = { width: 595, height: 842 } as const;
export const A4_LANDSCAPE = {
	width: A4_PORTRAIT.height,
	height: A4_PORTRAIT.width,
} as const;

export const PAGE_MARGIN = 70;
// Folga entre paineis vizinhos. A dobra fica no meio dela, entao o texto de um
// painel nunca encosta na lombada do outro.
export const PANEL_GUTTER = 24;

/**
 * Margens e folgas proprias das dobras que passam por corte e dobra.
 *
 * Sao menores que a margem de uma pagina inteira porque cada painel e uma
 * fracao da folha, e o papel ainda perde borda no corte e na dobra. Ficam aqui
 * para nao virar numero solto no modulo de templates.
 */
export const MINIZINE_MARGIN = 28;
export const MINIZINE_GUTTER = 16;
export const BOOKLET_MARGIN = 36;
/** Folga larga na lombada: o grampo nao pode encostar no texto. */
export const BOOKLET_GUTTER = 32;
// Dobras de tres paineis: a folga fica sobre a dobra, que e uma aresta viva.
export const TRIFOLD_MARGIN = 36;
export const TRIFOLD_GUTTER = 24;
// Sanfona: cada painel vira uma dobra, entao a folga se repete muitas vezes e
// precisa ser menor para nao comer a largura util.
export const ACCORDION_MARGIN = 32;
export const ACCORDION_GUTTER = 20;
// Gatefold: as duas portas se encontram no centro; a folga central e maior
// porque ali caem duas dobras encostadas.
export const GATEFOLD_MARGIN = 36;
export const GATEFOLD_GUTTER = 28;
// Livrinho de 16 paginas: 4x4 numa folha retrato. Paineis pequenos, margem e
// folga proporcionais.
export const MINIZINE16_MARGIN = 22;
export const MINIZINE16_GUTTER = 12;
export const CONTENT_WIDTH = A4_PORTRAIT.width - PAGE_MARGIN * 2;

export const A4 = { ...A4_PORTRAIT, margin: PAGE_MARGIN } as const;
export const A4_CONTENT_WIDTH = CONTENT_WIDTH;

// Paginas do zine (o painel diagramado, nao a folha A4).
// A area do painel e fixa: a caixa do texto e o que sobra dela depois do
// cabecalho, entao campo opcional vazio devolve a altura para o texto.
export const PANEL_HEIGHT = A4_PORTRAIT.height - PAGE_MARGIN * 2;

// Hierarquia tipografica fixa: titulo > subtitulo > data > corpo.
export const POEM_TITLE_SIZE = 20;
export const POEM_TITLE_LINE_HEIGHT = 26;
export const POEM_SUBTITLE_SIZE = 14;
export const POEM_SUBTITLE_LINE_HEIGHT = 20;
export const POEM_DATE_SIZE = 12;
export const POEM_DATE_LINE_HEIGHT = 16;
// Corpo do texto: o maximo e o teto que a hierarquia permite (abaixo da data),
// o minimo e o piso legivel. A bissecao escolhe o maior corpo inteiro da faixa
// que faz o texto caber na caixa.
export const POEM_BODY_SIZE = 11;
export const POEM_BODY_MAX_SIZE = POEM_DATE_SIZE - 1;
export const POEM_BODY_MIN_SIZE = 7;
export const POEM_LINE_HEIGHT = 16;
// Entrelinha e linha vazia proporcionais ao corpo escolhido.
export const POEM_LINE_HEIGHT_RATIO = POEM_LINE_HEIGHT / POEM_BODY_SIZE;
export const POEM_BLANK_LINE_RATIO = 0.5;

export const POEM_GAP_AFTER_TITLE = 4;
export const POEM_GAP_AFTER_SUBTITLE = 2;
export const POEM_GAP_AFTER_DATE = 2;
export const POEM_GAP_AFTER_HEADER = 24;

export const POEM_DIVIDER_THICKNESS = 0.5;
export const POEM_DIVIDER_COLOR = 0.75;
export const POEM_BODY_COLOR = 0.15;
export const POEM_DATE_COLOR = 0.5;
export const POEM_BLANK_LINE_HEIGHT = POEM_LINE_HEIGHT * POEM_BLANK_LINE_RATIO;

// Texto que nao cabe na caixa segue em pagina de continuacao identificada.
export const POEM_CONTINUATION_LABEL = "continuação";

// Numero da pagina no pe do painel. A faixa e reservada no layout, entao o
// texto do poema nunca desce ate ela; o numero entra depois, na imposicao, que
// e quem sabe o indice real da pagina. O corpo e o da data para o rodape nao
// competir com o titulo, e o cinza acompanha o da data.
export const POEM_PAGE_NUMBER_SIZE = POEM_DATE_SIZE;
export const POEM_PAGE_NUMBER_COLOR = POEM_DATE_COLOR;
// Respiro entre a ultima linha do texto e o numero. Sem ele o rodape encosta
// no ultimo verso, que e o pior lugar possivel para uma colisao.
export const POEM_PAGE_NUMBER_GAP = 10;
export const POEM_PAGE_NUMBER_LINE_HEIGHT = POEM_DATE_LINE_HEIGHT;
// Altura da faixa do rodape: o corpo mais o respiro acima dele.
export const POEM_PAGE_NUMBER_BAND = POEM_PAGE_NUMBER_LINE_HEIGHT + POEM_PAGE_NUMBER_GAP;

// Marcas de corte e dobra: curtos, finos e cinza para nao competir com o texto.
// A dobra sai tracejada; o corte, continuo. O comprimento cabe na menor margem
// do catalogo (22 pt) sem invadir o painel.
export const MARK_LENGTH = 14;
export const MARK_OFFSET = 18;
export const MARK_THICKNESS = 0.4;
export const MARK_COLOR = 0.6;
export const MARK_DASH_ARRAY = [3, 3];
// Os cantos recuam proporcionalmente a margem para caber tambem na menor
// margem do catalogo, sem invadir o painel.
export const MARK_OFFSET_RATIO = 0.6;
export const MARK_LENGTH_RATIO = 0.35;

// Pagina final de instrucoes de dobra. Fica em A4 retrato em qualquer dobra,
// porque acompanha o PDF impresso numa folha comum. A margem e maior que a da
// folha do zine: aqui nao ha corte, e a leitura pede respiro.
export const FOLD_GUIDE_MARGIN = 64;
export const FOLD_GUIDE_TITLE_SIZE = 22;
export const FOLD_GUIDE_LABEL_SIZE = 11;
export const FOLD_GUIDE_BODY_SIZE = 10;
export const FOLD_GUIDE_LINE_HEIGHT = 15;
export const FOLD_GUIDE_STEP_INDENT = 16;
export const FOLD_GUIDE_GAP_AFTER_TITLE = 14;
export const FOLD_GUIDE_BODY_COLOR = 0.15;
// Instrucoes secundarias em cinza: o autor acha o titulo e os passos sem ler
// o texto todo, e o cinza nao some na impressao preto e branco.
export const FOLD_GUIDE_NOTE_COLOR = 0.45;
export const FOLD_GUIDE_SLOT_LABEL_SIZE = 12;
// Altura maxima do diagrama da folha: ele nao pode empurrar as instrucoes
// para fora da pagina, e sobra altura para cinco passos e a nota de impressao.
export const FOLD_GUIDE_DIAGRAM_MAX_HEIGHT = 250;
export const FOLD_GUIDE_DIAGRAM_GAP = 30;
export const FOLD_GUIDE_LEGEND_SIZE = 7.5;

// A margem de seguranca e escolhida em milimetros e desenhada em pontos.
export const PT_PER_MM = 72 / 25.4;

export function mmToPt(mm: number): number {
        return mm * PT_PER_MM;
}

// Imagem no painel: o recorte acompanha a margem de seguranca, entao a imagem
// nunca e cortada pela guilhotina nem invade a area do texto.
// Ampliacao maxima sobre o encaixe que cabe no painel. Passar disso so
// acrescenta pixel borrado na impressao, sem ganhar enquadramento.
export const IMAGE_MAX_SCALE = 8;

// Menor escala aceita. Zero ou negativo tornaria o retangulo degenerado, e a
// imagem sumiria do painel sem o autor entender por que.
export const IMAGE_MIN_SCALE = 0.0001;

// Faixa da imagem no topo do painel, como fracao da altura util. O texto ocupa
// o resto, com o mesmo corpo em todas as paginas, entao a imagem nao muda a
// fonte escolhida pela bissecao.
export const IMAGE_BAND_RATIO = 0.4;

// Abaixo de 300 dpi a imagem ampliada perde definicao no papel. O valor e o
// piso usado pelo aviso do editor; a conta parte dos pixels naturais do arquivo
// e do tamanho em que a imagem sera impressa.
export const PRINT_DPI_TARGET = 300;
// Folga entre a imagem e o cabecalho, para o titulo nao encostar na imagem.
export const POEM_GAP_AFTER_IMAGE = 14;

// Veu claro sobre a imagem de capa: o texto continua escuro e legivel tanto
// sobre foto clara quanto escura, sem precisar trocar a cor do texto.
export const COVER_IMAGE_OVERLAY_COLOR = 1;
export const COVER_IMAGE_OVERLAY_OPACITY = 0.7;

// As formas livres vivem no dominio; o PDF so reexporta os mesmos numeros.
export {
        DEFAULT_SHAPE_COLOR,
        DEFAULT_SHAPE_HEIGHT,
        DEFAULT_SHAPE_THICKNESS,
        DEFAULT_SHAPE_WIDTH,
        MAX_SHAPE_THICKNESS,
        MIN_SHAPE_THICKNESS,
        SHAPE_ARC_SEGMENTS,
        SHAPE_DEFAULT_GAP,
        SHAPE_DEFAULT_OFFSET,
} from "../../domain/shape-block.ts";
