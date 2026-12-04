/**
 * O que vai na folha de compartilhamento do sistema.
 *
 * Fica fora do componente pelo mesmo motivo que `share.ts` fica fora da rota:
 * o componente nao tem teste, e o texto e a url tem regra propria (titulo vazio,
 * autor ausente, url absoluta). Uma funcao pura cobre isso sem navegador.
 */
export type DadosDeCompartilhamento = {
        title: string;
        text: string;
        url: string;
};

const TITULO_GENERICO = "Zine no Geração Zine";

function limpar(texto: string | null | undefined): string {
        return (texto ?? "").replace(/\s+/g, " ").trim();
}

/**
 * Monta titulo, texto e url para `navigator.share`.
 *
 * O titulo da folha e o nome do zine; sem titulo sobra o generico, senao o
 * cartao do sistema abre em branco. O texto credita o autor quando existe, e
 * `null` nunca vira a palavra "null" na tela.
 */
export function dadosDeCompartilhamento(input: {
        titulo: string;
        autor: string | null;
        url: string;
}): DadosDeCompartilhamento {
        const titulo = limpar(input.titulo) || TITULO_GENERICO;
        const autor = limpar(input.autor);

        return {
                title: titulo,
                text: autor ? `Zine de ${autor} no Geração Zine.` : "Zine no Geração Zine.",
                url: input.url,
        };
}
