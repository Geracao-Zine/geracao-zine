"use client";

import type { JSX, PointerEvent as ReactPointerEvent } from "react";
import { useId, useRef } from "react";
import type { PageImage } from "@/domain";
import type { ImageFitMode, ImageHandle } from "@/lib/image-adjust";
import {
        centralizePatch,
        fillImagePatch,
        geometryPatch,
        imageClip,
        imageFillScale,
        imageRectFor,
        isFreeAspect,
        panPatch,
        resetImagePatch,
        scaleForDrag,
        snapScale,
        snapStretch,
        stretchForDrag,
} from "@/lib/image-adjust";
import type { ImageBox } from "@/lib/image-adjust";

type Props = {
        image: PageImage;
        imageUrl: string | null;
        box: ImageBox;
        mode?: ImageFitMode;
        onChange: (patch: Partial<PageImage>) => void;
};

type Sessao = {
        handle: ImageHandle;
        startImage: PageImage;
        startPointer: { x: number; y: number };
};

type SessaoDeMovimento = {
        startPointer: { x: number; y: number };
        startOffsetX: number;
        startOffsetY: number;
};

type Alca = {
        handle: ImageHandle;
        label: string;
        cursor: string;
};

const HANDLES: Alca[] = [
        { handle: "nw", label: "canto superior esquerdo", cursor: "nwse-resize" },
        { handle: "n", label: "borda superior", cursor: "ns-resize" },
        { handle: "ne", label: "canto superior direito", cursor: "nesw-resize" },
        { handle: "e", label: "borda direita", cursor: "ew-resize" },
        { handle: "se", label: "canto inferior direito", cursor: "nwse-resize" },
        { handle: "s", label: "borda inferior", cursor: "ns-resize" },
        { handle: "sw", label: "canto inferior esquerdo", cursor: "nesw-resize" },
        { handle: "w", label: "borda esquerda", cursor: "ew-resize" },
];

const FRACOES: Record<ImageHandle, { x: number; y: number }> = {
        nw: { x: 0, y: 0 },
        n: { x: 0.5, y: 0 },
        ne: { x: 1, y: 0 },
        e: { x: 1, y: 0.5 },
        se: { x: 1, y: 1 },
        s: { x: 0.5, y: 1 },
        sw: { x: 0, y: 1 },
        w: { x: 0, y: 0.5 },
};

function pointInBox(
        event: ReactPointerEvent<HTMLElement>,
        element: HTMLElement,
        box: ImageBox
): { x: number; y: number } {
        const rect = element.getBoundingClientRect();

        return {
                x: ((event.clientX - rect.left) / rect.width) * box.width,
                y: ((event.clientY - rect.top) / rect.height) * box.height,
        };
}

/**
 * Ajuste da imagem no painel.
 *
 * A proporcao fica travada por padrao: qualquer alca muda a escala uniforme.
 * O modo livre troca a escala uniforme por multiplicadores de eixo e mostra o
 * aviso de deformacao. O preview usa o mesmo `imageRect` do PDF, entao o que a
 * tela mostra e o que a impressao entrega.
 */
export default function AjusteDeImagem({
        image,
        imageUrl,
        box,
        mode = "fit",
        onChange,
}: Props): JSX.Element {
        const tituloId = useId();
        const containerRef = useRef<HTMLDivElement | null>(null);
        const sessao = useRef<Sessao | null>(null);
        const movimento = useRef<SessaoDeMovimento | null>(null);
        const rect = imageRectFor(image, box, mode);
        const clip = rect ? imageClip(rect, box) : null;
        const livre = isFreeAspect(image);
        const escalaDoPainel = imageFillScale(image, box, mode);
        const podeMover = rect
                ? rect.width > box.width + 0.5 || rect.height > box.height + 0.5
                : false;

        const comecarArraste = (
                event: ReactPointerEvent<HTMLButtonElement>,
                handle: ImageHandle
        ): void => {
                const element = containerRef.current;

                if (!element) {
                        return;
                }

                event.preventDefault();
                event.currentTarget.setPointerCapture(event.pointerId);
                sessao.current = {
                        handle,
                        startImage: image,
                        startPointer: pointInBox(event, element, box),
                };
        };

        const mover = (event: ReactPointerEvent<HTMLButtonElement>): void => {
                const element = containerRef.current;
                const atual = sessao.current;

                if (!element || !atual) {
                        return;
                }

                event.preventDefault();
                const pointer = pointInBox(event, element, box);

                if (isFreeAspect(atual.startImage)) {
                        const { stretchX, stretchY } = stretchForDrag(
                                atual.handle,
                                atual.startPointer,
                                pointer,
                                box,
                                atual.startImage.stretchX ?? 1,
                                atual.startImage.stretchY ?? 1
                        );

                        onChange(
                                geometryPatch(atual.startImage, box, mode, {
                                        scale: atual.startImage.scale,
                                        stretchX: snapStretch(stretchX),
                                        stretchY: snapStretch(stretchY),
                                        freeAspect: true,
                                })
                        );
                        return;
                }

                const scale = snapScale(
                        scaleForDrag(
                                atual.handle,
                                atual.startPointer,
                                pointer,
                                box,
                                atual.startImage.scale
                        ),
                        atual.startImage,
                        box,
                        mode
                );

                onChange(
                        geometryPatch(atual.startImage, box, mode, {
                                scale,
                                stretchX: 1,
                                stretchY: 1,
                                freeAspect: false,
                        })
                );
        };

        const comecarMovimento = (event: ReactPointerEvent<HTMLDivElement>): void => {
                const element = containerRef.current;

                if (!element || !podeMover) {
                        return;
                }

                event.preventDefault();
                event.currentTarget.setPointerCapture(event.pointerId);
                movimento.current = {
                        startPointer: pointInBox(event, element, box),
                        startOffsetX: image.offsetX,
                        startOffsetY: image.offsetY,
                };
        };

        const moverImagem = (event: ReactPointerEvent<HTMLDivElement>): void => {
                const element = containerRef.current;
                const atual = movimento.current;

                if (!element || !atual) {
                        return;
                }

                event.preventDefault();
                const pointer = pointInBox(event, element, box);

                onChange(
                        panPatch(
                                image,
                                box,
                                mode,
                                { offsetX: atual.startOffsetX, offsetY: atual.startOffsetY },
                                {
                                        x: pointer.x - atual.startPointer.x,
                                        y: pointer.y - atual.startPointer.y,
                                }
                        )
                );
        };

        const terminarMovimento = (event: ReactPointerEvent<HTMLDivElement>): void => {
                movimento.current = null;

                if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                        event.currentTarget.releasePointerCapture(event.pointerId);
                }
        };

        const terminar = (event: ReactPointerEvent<HTMLButtonElement>): void => {
                sessao.current = null;

                if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                        event.currentTarget.releasePointerCapture(event.pointerId);
                }
        };

        const alternarLivre = (checked: boolean): void => {
                onChange(
                        geometryPatch(image, box, mode, {
                                scale: image.scale,
                                stretchX: 1,
                                stretchY: 1,
                                freeAspect: checked,
                        })
                );
        };

        return (
                <section className="mt-3 space-y-2" aria-labelledby={tituloId}>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                                <h3 id={tituloId} className="text-xs font-semibold">
                                        Ajustar imagem
                                </h3>
                                <span className="text-[11px] text-[var(--muted)]">
                                        Escala {Math.round(image.scale * 100)}%
                                        {escalaDoPainel > 1.001
                                                ? ` · painel inteiro em ${Math.round(escalaDoPainel * 100)}%`
                                                : ""}
                                </span>
                        </div>

                        <div
                                ref={containerRef}
                                className="relative mx-auto w-full max-w-md touch-none"
                                style={{ aspectRatio: `${box.width} / ${box.height}` }}
                        >
                                <div
                                        className={`absolute inset-0 overflow-hidden rounded-lg border border-zinc-300 bg-[repeating-conic-gradient(#f4f4f5_0%_25%,#ffffff_0%_50%)] bg-[length:16px_16px] dark:border-zinc-600 dark:bg-[repeating-conic-gradient(#27272a_0%_25%,#18181b_0%_50%)] ${
                                                podeMover ? "cursor-move touch-none" : ""
                                        }`}
                                        onPointerDown={comecarMovimento}
                                        onPointerMove={moverImagem}
                                        onPointerUp={terminarMovimento}
                                        onPointerCancel={terminarMovimento}
                                >
                                        {imageUrl && rect ? (
                                                <div
                                                        aria-hidden="true"
                                                        className="pointer-events-none absolute select-none bg-no-repeat"
                                                        style={{
                                                                left: `${(rect.x / box.width) * 100}%`,
                                                                top: `${(rect.y / box.height) * 100}%`,
                                                                width: `${(rect.width / box.width) * 100}%`,
                                                                height: `${(rect.height / box.height) * 100}%`,
                                                                backgroundImage: `url(${imageUrl})`,
                                                                backgroundSize: "100% 100%",
                                                        }}
                                                />
                                        ) : (
                                                <span className="absolute inset-0 flex items-center justify-center text-xs text-[var(--muted)]">
                                                        Carregando imagem...
                                                </span>
                                        )}
                                </div>

                                {clip
                                        ? HANDLES.map((alca) => {
                                                  const fracao = FRACOES[alca.handle];

                                                  return (
                                                          <button
                                                                  key={alca.handle}
                                                                  type="button"
                                                                  aria-label={`Redimensionar pelo ${alca.label}`}
                                                                  onPointerDown={(event) =>
                                                                          comecarArraste(event, alca.handle)
                                                                  }
                                                                  onPointerMove={mover}
                                                                  onPointerUp={terminar}
                                                                  onPointerCancel={terminar}
                                                                  className="absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[var(--purple-dark)] shadow-md"
                                                                  style={{
                                                                          left: `${((clip.x + clip.width * fracao.x) / box.width) * 100}%`,
                                                                          top: `${((clip.y + clip.height * fracao.y) / box.height) * 100}%`,
                                                                          cursor: alca.cursor,
                                                                  }}
                                                          />
                                                  );
                                          })
                                        : null}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-xs">
                                <button
                                        type="button"
                                        onClick={() => onChange(fillImagePatch(image, box, mode))}
                                        className="rounded-full border border-zinc-400 px-3 py-1 font-semibold hover:border-[var(--purple)] dark:border-zinc-600"
                                >
                                        100% do painel
                                </button>
                                <button
                                        type="button"
                                        onClick={() => onChange(resetImagePatch())}
                                        className="rounded-full border border-zinc-400 px-3 py-1 font-semibold hover:border-[var(--purple)] dark:border-zinc-600"
                                >
                                        Voltar ao encaixe
                                </button>
                                <button
                                        type="button"
                                        onClick={() => onChange(centralizePatch())}
                                        disabled={image.offsetX === 0 && image.offsetY === 0}
                                        className="rounded-full border border-zinc-400 px-3 py-1 font-semibold hover:border-[var(--purple)] disabled:opacity-40 dark:border-zinc-600"
                                >
                                        Centralizar
                                </button>
                                <label className="flex items-center gap-1">
                                        <input
                                                type="checkbox"
                                                checked={livre}
                                                onChange={(event) => alternarLivre(event.target.checked)}
                                        />
                                        Proporção livre
                                </label>
                        </div>

                        {livre ? (
                                <p
                                        role="status"
                                        className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200"
                                >
                                        Proporção livre: arrastar uma alça pode deformar a imagem. Desmarque para
                                        voltar a manter a proporção.
                                </p>
                        ) : (
                                <p className="text-[11px] text-[var(--muted)]">
                                        Arraste as alças para ampliar ou diminuir. A proporção do arquivo é
                                        mantida.
                                </p>
                        )}

                        <p className="text-[11px] text-[var(--muted)]">
                                {podeMover
                                        ? "Arraste a imagem dentro da moldura para escolher o recorte. O excedente fica cortado."
                                        : "Amplie a imagem para poder mover o enquadramento."}
                        </p>
                </section>
        );
}
