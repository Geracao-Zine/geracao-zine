/**
 * Cor de fundo de uma pagina do zine.
 *
 * O valor viaja como hexadecimal `#rrggbb` no rascunho e no zine salvo. O
 * branco e o padrao porque e o que a impressao entrega sem gastar tinta.
 */
export const DEFAULT_PAGE_BACKGROUND = "#ffffff";

export const PAGE_BACKGROUND_PRESETS = [
        { color: "#ffffff", label: "Papel" },
        { color: "#fbf7ef", label: "Creme" },
        { color: "#f5e6c8", label: "Areia" },
        { color: "#fff3c4", label: "Amarelo" },
        { color: "#f7d9d9", label: "Rosa" },
        { color: "#dcefe2", label: "Verde" },
        { color: "#dbe7ff", label: "Azul" },
        { color: "#e8dcff", label: "Lilás" },
] as const;

export type PageBackgroundPreset = (typeof PAGE_BACKGROUND_PRESETS)[number];

const HEX_CURTO = /^#([0-9a-f]{3})$/i;
const HEX_COMPLETO = /^#([0-9a-f]{6})$/i;

/**
 * Normaliza uma cor vinda de JSON ou de um campo de formulario.
 *
 * Aceita `#rgb` e `#rrggbb`, devolve sempre minusculo com seis digitos. Valor
 * invalido cai no fallback, que por padrao e o branco.
 */
export function pageBackgroundFrom(
        value: unknown,
        fallback: string = DEFAULT_PAGE_BACKGROUND
): string {
        if (typeof value !== "string") {
                return fallback;
        }

        const cor = value.trim();
        const curta = cor.match(HEX_CURTO);

        if (curta) {
                return `#${curta[1]
                        .split("")
                        .map((digito) => digito + digito)
                        .join("")
                        .toLowerCase()}`;
        }

        return HEX_COMPLETO.test(cor) ? cor.toLowerCase() : fallback;
}

/** Cor valida para uma pagina, ou null quando o campo nao veio no JSON. */
export function pageBackgroundOrNull(value: unknown): string | null {
        if (typeof value !== "string") {
                return null;
        }

        const cor = pageBackgroundFrom(value, "");

        return cor === "" ? null : cor;
}

/** Canais RGB no intervalo 0..1, o mesmo espaco que o `pdf-lib` usa. */
export function hexToRgb(color: string): { r: number; g: number; b: number } {
        const cor = pageBackgroundFrom(color);
        const numero = Number.parseInt(cor.slice(1), 16);

        return {
                r: ((numero >> 16) & 0xff) / 255,
                g: ((numero >> 8) & 0xff) / 255,
                b: (numero & 0xff) / 255,
        };
}

/** Luminancia relativa (WCAG), usada para avisar sobre fundo escuro. */
export function pageBackgroundLuminance(color: string): number {
        const { r, g, b } = hexToRgb(color);
        const canal = (valor: number): number =>
                valor <= 0.03928 ? valor / 12.92 : ((valor + 0.055) / 1.055) ** 2.4;

        return 0.2126 * canal(r) + 0.7152 * canal(g) + 0.0722 * canal(b);
}

/** Fundo escuro pede aviso: o texto do zine e preto e perde contraste. */
export function isDarkPageBackground(color: string): boolean {
        return pageBackgroundLuminance(color) < 0.35;
}
