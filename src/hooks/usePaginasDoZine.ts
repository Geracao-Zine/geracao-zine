"use client";

import { useEffect, useMemo, useState } from "react";
import type { Cover, PageImage, PoemPage, ZineFormat } from "@/domain";
import { formatIsoDate } from "@/domain";
import type { FontId } from "@/lib/fonts";
import { layoutPreview, loadPanelFonts, previewPanelFor, withPageNumber } from "@/lib/preview";
import type { PanelLayout } from "@/lib/preview";

export type PaginaDoZine = {
	key: string;
	layout: PanelLayout;
	/** Nome curto para o anuncio do carrossel e para o rotulo dos pontos. */
	label: string;
	font: FontId;
	/** Imagem desta pagina, quando a pagina tem uma. */
	image: PageImage | null;
};

type Estado = { chave: string; paginas: PaginaDoZine[] };

type Entrada = {
	cover: Cover;
	poems: PoemPage[];
	format: ZineFormat;
	safetyMargin: number;
	pageNumbers: boolean;
	background: string;
	images: Record<string, PageImage>;
	coverImage: PageImage | null;
};

const VAZIO: PaginaDoZine[] = [];

/**
 * Todas as paginas do zine na ordem de leitura, com a capa na frente.
 *
 * A capa entra como pagina porque na leitura ela e uma pagina como as outras.
 * A medicao usa o mesmo motor e as mesmas fontes do PDF, e a capa recebe a
 * fonte do autor no subtitulo, como `coverPanel` faz na geracao: sem isso o
 * nome do autor quebraria em lugar diferente do papel.
 *
 * Cada poesia e medida uma vez so; o numero das continuacoes sai do tamanho da
 * lista, e nao de uma segunda medicao.
 *
 * A medicao depende do **conteudo** das entradas, nao da identidade delas: quem
 * chama recria `poems` a cada render, e reagir a identidade mediria o zine
 * inteiro de novo a cada tecla do editor.
 */
export function usePaginasDoZine(
	cover: Cover,
	poems: PoemPage[],
	format: ZineFormat,
	safetyMargin: number,
	pageNumbers: boolean,
	background: string,
	images: Record<string, PageImage> = {},
	coverImage: PageImage | null = null
): PaginaDoZine[] {
	const [estado, setEstado] = useState<Estado | null>(null);
	const chave = JSON.stringify([
		cover,
		poems,
		format,
		safetyMargin,
		pageNumbers,
		background,
		images,
		coverImage,
	]);

	// Congela as entradas por conteudo: `chave` e a unica dependencia do efeito,
	// entao ele nao pode enxergar objetos novos recriados pelo pai a cada render.
	const entrada = useMemo<Entrada>(
		() => ({ cover, poems, format, safetyMargin, pageNumbers, background, images, coverImage }),
		// eslint-disable-next-line react-hooks/exhaustive-deps
		[chave]
	);

	useEffect(() => {
		let ativo = true;
		const {
			cover: capaDoZine,
			poems: poesias,
			format: dobra,
			safetyMargin: margem,
			pageNumbers: numerar,
			background: fundo,
			images: imagens,
			coverImage: imagemDaCapa,
		} = entrada;
		const painel = previewPanelFor(dobra);

		Promise.all([loadPanelFonts(capaDoZine.titleFont), loadPanelFonts(capaDoZine.authorFont)]).then(
			([fontesDoTitulo, fontesDoAutor]) => {
				if (!ativo) {
					return;
				}

				const capa = layoutPreview(
					{
						title: capaDoZine.title,
						subtitle: capaDoZine.author,
						date: formatIsoDate(capaDoZine.date),
						body: "",
						background: fundo,
					},
					{ ...fontesDoTitulo, subtitle: fontesDoAutor.subtitle },
					painel,
					margem,
					imagemDaCapa
				)[0];

				const paginas: PaginaDoZine[] = capa
					? [
							{
								key: "capa",
								layout: capa,
								label: "Capa",
								font: capaDoZine.titleFont,
								image: imagemDaCapa,
							},
						]
					: [];

				let numero = 1;

				for (const poem of poesias) {
					const blocos = layoutPreview(
						{
							title: poem.title,
							subtitle: poem.subtitle,
							date: formatIsoDate(poem.date),
							body: poem.body,
							background: poem.background ?? fundo,
						},
						fontesDoTitulo,
						painel,
						margem,
						imagens[poem.id] ?? null,
						poem.blocks,
						poem.shapes,
						numerar,
						poem.imageBlocks,
						poem.qrBlocks,
					);
					const titulo = poem.title.trim() || "Poesia";

					blocos.forEach((layout, posicao) => {
						const atual = numero + posicao;

						paginas.push({
							key: `${poem.id}-${posicao}`,
							// `withPageNumber` devolve o layout intacto quando a faixa
							// nao foi reservada, entao nao precisa de guarda.
							layout: withPageNumber(layout, atual, fontesDoTitulo.date),
							label:
								posicao === 0
									? `Pagina ${atual} - ${titulo}`
									: `Continuacao ${posicao} - pagina ${atual}`,
							font: capaDoZine.titleFont,
							image: imagens[poem.id] ?? null,
						});
					});

					numero += blocos.length;
				}

				setEstado({ chave, paginas });
			},
			() => undefined
		);

		return () => {
			ativo = false;
		};
	}, [chave, entrada]);

	return estado?.chave === chave ? estado.paginas : VAZIO;
}
