"use client";

import type { JSX } from "react";
import { useId } from "react";
import type { FontId } from "@/lib/fonts";
import { gray, panelDrawables } from "@/lib/preview";
import type { PanelLayout } from "@/lib/preview";
import { shapePoints } from "@/lib/shape-geometry";

// As fontes vivem em globals.css apontando para os mesmos TTF que o PDF embute.
const FAMILY: Record<FontId, string> = {
	geistSans: "Geist Zine Sans",
	geistMono: "Geist Zine Mono",
};

type Props = {
	layout: PanelLayout;
	/** Nome acessivel da pagina. */
	label: string;
	font: FontId;
	/** URL da imagem da pagina; sem ela o elemento de imagem nao desenha. */
	imageUrl?: string | null;
	/** Texto alternativo da imagem, quando ela tem descricao. */
	imageAlt?: string | null;
	/** Ajuste de tamanho; o padrao ocupa a largura disponivel. */
	className?: string;
};

/**
 * Uma pagina do zine desenhada em SVG.
 *
 * O desenho consome `panelDrawables`, os mesmos comandos que o PDF usa, e por
 * isso a tela e o papel nao divergem. Fica isolado num componente porque agora
 * dois lugares desenham pagina: a revisao do assistente, que empilha as
 * continuacoes, e a leitura, que mostra uma por vez no carrossel.
 */
export default function PaginaDesenhada({
	layout,
	label,
	font,
	imageUrl = null,
	imageAlt = null,
	className = "w-full",
}: Props): JSX.Element {
	const recorteId = useId();

	return (
		<svg
			viewBox={`0 0 ${layout.width} ${layout.height}`}
			role="img"
			aria-label={imageAlt?.trim() ? `${label}. ${imageAlt.trim()}` : label}
			className={`${className} rounded-lg border border-zinc-400 bg-white dark:border-zinc-600`}
		>
			{layout.background ? (
				<rect
					x={0}
					y={0}
					width={layout.width}
					height={layout.height}
					fill={layout.background}
				/>
			) : null}
			{panelDrawables(layout).map((item, itemIndex) => {
				if (item.kind === "image") {
					if (!imageUrl) {
						return null;
					}

					const recorte = `recorte-${recorteId}-${itemIndex}`;

					return (
						<g key={`image-${itemIndex}`}>
							<defs>
								{/* Mesma faixa que o PDF recorta: ampliar na tela mostra o
								    mesmo enquadramento que sai na impressao. */}
								<clipPath id={recorte}>
									<rect
										x={item.clipX}
										y={item.clipY}
										width={item.clipWidth}
										height={item.clipHeight}
									/>
								</clipPath>
							</defs>
							<image
								href={imageUrl}
								x={item.x}
								y={item.y}
								width={item.width}
								height={item.height}
								preserveAspectRatio="none"
								clipPath={`url(#${recorte})`}
							/>
						</g>
					);
				}

				if (item.kind === "shape") {
					const points = shapePoints(item.shape, {
						x: item.x,
						y: item.y,
						width: item.width,
						height: item.height,
					});

					return (
						<polyline
							key={`shape-${itemIndex}`}
							points={points.map((point) => `${point.x},${point.y}`).join(" ")}
							fill="none"
							stroke={gray(item.color)}
							strokeWidth={item.thickness}
						/>
					);
				}

				if (item.kind === "rule") {
					return (
						<line
							key={`rule-${itemIndex}`}
							x1={item.x1}
							x2={item.x2}
							y1={item.y1}
							y2={item.y2}
							stroke={gray(item.color)}
							strokeWidth={item.thickness}
						/>
					);
				}

				return (
					<text
						key={`text-${itemIndex}`}
						x={item.x}
						y={item.y}
						fontFamily={FAMILY[item.font ?? font]}
						fontWeight={item.role === "title" ? 700 : 400}
						fontSize={item.size}
						fill={gray(item.color)}
						xmlSpace="preserve"
					>
						{item.text}
					</text>
				);
			})}
		</svg>
	);
}
