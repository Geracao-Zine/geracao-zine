import { marked } from "marked";
import termosMarkdown from "../../../TERMOS_DE_USO.md?raw";
import privacidadeMarkdown from "../../../POLITICA_DE_PRIVACIDADE.md?raw";

function markdownParaHtml(markdown: string): string {
        // No app os links precisam apontar para as rotas; no GitHub os mesmos
        // textos precisam apontar para os arquivos versionados.
        return marked.parse(
                markdown
                        .replaceAll("./TERMOS_DE_USO.md", "/termos")
                        .replaceAll("./POLITICA_DE_PRIVACIDADE.md", "/privacidade"),
                { async: false, gfm: true }
        );
}

export const TERMOS_HTML = markdownParaHtml(termosMarkdown);
export const PRIVACIDADE_HTML = markdownParaHtml(privacidadeMarkdown);
