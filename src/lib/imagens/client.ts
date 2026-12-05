import { naturalSize } from "../image-file.ts";
import {
        IMAGE_MAX_BYTES,
        IMAGE_MAX_BYTES_LABEL,
        IMAGE_MAX_DIMENSION,
        IMAGE_MAX_INPUT_BYTES,
        IMAGE_MAX_INPUT_BYTES_LABEL,
        IMAGE_MAX_PIXELS,
        printPixelsFor,
} from "./limits.ts";
import type { PrintPixels } from "./limits.ts";
import { recomporParaImpressao } from "./recompose.ts";
import type {
        ResultadoEnvioImagem,
        ResultadoRemocaoImagem,
        UploadedImage,
} from "./types.ts";

const MENSAGEM_FALHA = "Não foi possível enviar a imagem. Tente novamente.";
const MENSAGEM_RECOMPOSICAO = `A imagem continua acima de ${IMAGE_MAX_BYTES_LABEL} depois do ajuste para impressão. Use uma foto menor.`;
const ALVO_PADRAO = printPixelsFor(595.28, 841.89);

const MENSAGENS: Record<string, string> = {
        nao_autenticado: "Entre na sua conta para enviar imagens.",
        sessao_invalida: "Sua sessão expirou. Entre novamente para enviar imagens.",
        termos_pendentes: "Aceite os termos para enviar imagens.",
        imagem_grande: `A imagem pode ter no máximo ${IMAGE_MAX_BYTES_LABEL}.`,
        formato_invalido: "Use PNG ou JPEG.",
        imagem_invalida: "Não foi possível ler a imagem. Use PNG ou JPEG.",
        imagem_vazia: "O arquivo está vazio.",
        arquivo_ausente: "Escolha uma imagem.",
        armazenamento_indisponivel: "O armazenamento de imagens não está configurado.",
};

export function urlDaImagem(assetId: string, zineId?: string | null): string {
        const base = `/api/imagens/${encodeURIComponent(assetId)}`;

        return zineId ? `${base}?zine=${encodeURIComponent(zineId)}` : base;
}

function imagemDoCorpo(value: unknown): UploadedImage | null {
        if (!value || typeof value !== "object") {
                return null;
        }

        const imagem = (value as { imagem?: unknown }).imagem;

        if (!imagem || typeof imagem !== "object") {
                return null;
        }

        const dados = imagem as Record<string, unknown>;

        if (
                typeof dados.id !== "string" ||
                (dados.mime !== "image/png" && dados.mime !== "image/jpeg") ||
                typeof dados.width !== "number" ||
                typeof dados.height !== "number" ||
                typeof dados.byteSize !== "number"
        ) {
                return null;
        }

        return {
                id: dados.id,
                mime: dados.mime,
                width: dados.width,
                height: dados.height,
                byteSize: dados.byteSize,
        };
}

/**
 * Envia a imagem pelo endpoint autenticado e devolve a referencia persistida.
 *
 * A validacao local evita uma ida ao servidor para erro obvio; o servidor
 * repete tudo porque o cliente nao e confiavel.
 */
export async function enviarImagem(
        file: File,
        target: PrintPixels = ALVO_PADRAO,
        fetcher: typeof fetch = fetch
): Promise<ResultadoEnvioImagem> {
        if (file.size > IMAGE_MAX_INPUT_BYTES) {
                return {
                        ok: false,
                        motivo: `A imagem pode ter no máximo ${IMAGE_MAX_INPUT_BYTES_LABEL}.`,
                };
        }

        const preparada = await recomporParaImpressao(file, target.width, target.height);

        if (preparada.size > IMAGE_MAX_BYTES) {
                return { ok: false, motivo: MENSAGEM_RECOMPOSICAO, codigo: "imagem_grande" };
        }

        const bytes = new Uint8Array(await preparada.arrayBuffer());
        const tamanho = naturalSize(bytes);

        if (!tamanho) {
                return { ok: false, motivo: "Use PNG ou JPEG." };
        }

        if (
                tamanho.width > IMAGE_MAX_DIMENSION ||
                tamanho.height > IMAGE_MAX_DIMENSION ||
                tamanho.width * tamanho.height > IMAGE_MAX_PIXELS
        ) {
                return { ok: false, motivo: "A imagem tem dimensões grandes demais para o zine." };
        }

        const corpo = new FormData();
        corpo.append("arquivo", preparada);

        try {
                const resposta = await fetcher("/api/imagens", {
                        method: "POST",
                        body: corpo,
                        credentials: "same-origin",
                        headers: { accept: "application/json" },
                });
                const dados = await resposta.json().catch(() => null);

                if (!resposta.ok) {
                        const codigo =
                                dados && typeof dados === "object" && "error" in dados
                                        ? String((dados as { error: unknown }).error)
                                        : undefined;

                        return {
                                ok: false,
                                codigo,
                                motivo: (codigo && MENSAGENS[codigo]) || MENSAGEM_FALHA,
                        };
                }

                const imagem = imagemDoCorpo(dados);

                if (!imagem) {
                        return { ok: false, motivo: MENSAGEM_FALHA };
                }

                return { ok: true, imagem };
        } catch {
                return { ok: false, motivo: MENSAGEM_FALHA };
        }
}

export async function removerImagem(
        assetId: string,
        fetcher: typeof fetch = fetch
): Promise<ResultadoRemocaoImagem> {
        try {
                const resposta = await fetcher(urlDaImagem(assetId), {
                        method: "DELETE",
                        credentials: "same-origin",
                        headers: { accept: "application/json" },
                });

                if (resposta.ok) {
                        return { ok: true };
                }

                const dados = await resposta.json().catch(() => null);
                const codigo =
                        dados && typeof dados === "object" && "error" in dados
                                ? String((dados as { error: unknown }).error)
                                : undefined;

                return { ok: false, codigo, motivo: MENSAGEM_FALHA };
        } catch {
                return { ok: false, motivo: MENSAGEM_FALHA };
        }
}
