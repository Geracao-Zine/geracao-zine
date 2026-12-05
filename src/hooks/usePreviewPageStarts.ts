"use client";

import { useEffect, useState } from "react";
import type { PageImage, PoemPage, ZineFormat } from "@/domain";
import { formatIsoDate } from "@/domain";
import type { FontId } from "@/lib/fonts";
import {
	layoutPreview,
	loadPanelFonts,
	previewPageStarts,
	previewPanelFor,
} from "@/lib/preview";

const SEM_NUMERACAO: number[] = [];

/**
 * Contagem pronta e a chave do estado que a produziu.
 *
 * Guardar a chave evita devolver numeros de uma edicao anterior enquanto a
 * nova medicao nao termina: o preview so usa a contagem que corresponde ao
 * conteudo atual.
 */
type Contagem = { chave: string; starts: number[] };

/**
 * Numero da primeira pagina de cada poesia no preview.
 *
 * O preview mostra uma poesia por vez, mas o numero depende do zine inteiro: a
 * poesia seguinte comeca depois de todas as paginas da anterior. A contagem usa
 * o mesmo layout do PDF (mesmas fontes, mesmo painel, mesma faixa de rodape),
 * senao o numero na tela divergiria do papel.
 *
 * Devolve lista vazia enquanto as fontes carregam ou com a numeracao desligada;
 * quem consome cai no numero padrao.
 */
export function usePreviewPageStarts(
	poems: PoemPage[],
	font: FontId,
	format: ZineFormat,
	safetyMargin: number,
	images: Record<string, PageImage>,
	enabled: boolean
): number[] {
	const [contagem, setContagem] = useState<Contagem | null>(null);
	const chave = JSON.stringify([font, format, safetyMargin, enabled, poems, images]);

	useEffect(() => {
		if (!enabled) {
			return;
		}

		let active = true;
		const painel = previewPanelFor(format);

		loadPanelFonts(font).then(
			(fonts) => {
				if (!active) {
					return;
				}

				const counts = poems.map(
					(poem) =>
						layoutPreview(
							{
								title: poem.title,
								subtitle: poem.subtitle,
								date: formatIsoDate(poem.date),
								body: poem.body,
							},
							fonts,
							painel,
							safetyMargin,
							images[poem.id] ?? null,
							poem.blocks,
							poem.shapes,
							true,
							poem.imageBlocks,
							poem.qrBlocks,
						).length
				);

				setContagem({ chave, starts: previewPageStarts(counts) });
			},
			() => undefined
		);

		return () => {
			active = false;
		};
	}, [poems, font, format, safetyMargin, images, enabled, chave]);

	return contagem?.chave === chave ? contagem.starts : SEM_NUMERACAO;
}
