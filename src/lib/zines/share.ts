import type { PrismaClient } from "../../generated/prisma/client.ts";
import type { ZineDraft } from "../../domain/draft.ts";
import { parseDraft } from "../../domain/draft.ts";
import { formatOption } from "../../domain/format.ts";
import { poemPages } from "../../domain/zine.ts";
import { getPublicZine } from "./repo.ts";

/**
 * Metadados de compartilhamento de um zine publico.
 *
 * O titulo e a descricao sao montados aqui, e nao na rota, porque a rota nao
 * tem teste: uma funcao pura cobre o corte de tamanho e o caso do zine sem
 * titulo sem precisar de banco.
 */
export type ShareMetadata = {
        title: string;
        description: string;
};

/** Limites usuais de exibicao em cartao social; acima disso o texto e cortado. */
export const SHARE_TITLE_MAX = 60;
export const SHARE_DESCRIPTION_MAX = 160;

/** Usado quando o zine nao pode ser lido: nao revela titulo nem autoria. */
export const SHARE_FALLBACK: ShareMetadata = {
        title: "Zine no Geração Zine",
        description: "Leia zines autorais imprimíveis no Geração Zine.",
};

const SUFIXO_DO_SITE = " — Geração Zine";

/**
 * Corta no limite sem quebrar palavra, e so entao acrescenta a reticencia.
 *
 * Cortar no meio de uma palavra aparece no cartao social como texto truncado
 * pelo sistema; cortar no espaco anterior parece escolha editorial.
 */
export function resumir(texto: string, limite: number): string {
        const limpo = texto.replace(/\s+/g, " ").trim();

        if (limpo.length <= limite) {
                return limpo;
        }

        const corte = limpo.slice(0, limite - 1);
        const ultimoEspaco = corte.lastIndexOf(" ");

        return `${(ultimoEspaco > 0 ? corte.slice(0, ultimoEspaco) : corte).trimEnd()}…`;
}

function tituloDoZine(titulo: string): string {
        const limpo = titulo.replace(/\s+/g, " ").trim();

        if (!limpo) {
                return SHARE_FALLBACK.title;
        }

        // O sufixo entra depois do corte para o limite valer sobre o titulo do
        // autor: cortar o conjunto comeria justamente a parte que identifica o site.
        return `${resumir(limpo, SHARE_TITLE_MAX - SUFIXO_DO_SITE.length)}${SUFIXO_DO_SITE}`;
}

function descricaoDoZine(autor: string | null, draft: ZineDraft | null): string {
        const nome = autor?.replace(/\s+/g, " ").trim();

        if (!draft) {
                return nome
                        ? `Zine de ${nome} no Geração Zine.`
                        : SHARE_FALLBACK.description;
        }

        const poesias = poemPages(draft.doc).length;
        const dobra = formatOption(draft.format)?.label ?? draft.format;
        const partes = [
                poesias === 1 ? "1 poesia" : `${poesias} poesias`,
                `dobra ${dobra}`,
        ];

        const corpo = partes.join(", ");

        return resumir(
                nome ? `Zine de ${nome}: ${corpo}.` : `Zine com ${corpo}.`,
                SHARE_DESCRIPTION_MAX
        );
}

/**
 * Monta os metadados a partir do que a rota conseguiu ler.
 *
 * `draft` nulo significa conteudo ilegivel, nao zine inexistente: nesse caso a
 * descricao cai no texto generico em vez de mentir sobre a quantidade de paginas.
 */
export function shareMetadataFor(input: {
        title: string;
        author: string | null;
        draft: ZineDraft | null;
}): ShareMetadata {
        return {
                title: tituloDoZine(input.title),
                description: descricaoDoZine(input.author, input.draft),
        };
}

/**
 * Metadados de um zine lido do banco, sem sessao.
 *
 * `getPublicZine` filtra por `visibility: "public"`: zine privado alheio,
 * id malformado e banco fora do ar terminam todos no mesmo fallback. Distinguir
 * os casos aqui devolveria por metadado o que o corpo da pagina esconde — e o
 * cartao social e justamente o que circula fora do site.
 */
export async function shareMetadataForId(
        db: PrismaClient,
        id: string
): Promise<ShareMetadata> {
        try {
                const zine = await getPublicZine(db, id);

                return shareMetadataFor({
                        title: zine.title,
                        author: zine.author.name,
                        draft: parseDraft(JSON.stringify(zine.content)),
                });
        } catch {
                return SHARE_FALLBACK;
        }
}
