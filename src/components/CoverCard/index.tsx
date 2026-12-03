import type { JSX } from "react";
import type { Cover } from "@/domain";
import { authorClassOf, titleClassOf } from "@/domain";

type Props = {
        cover: Cover;
        formattedDate: string;
        /** URL do blob da imagem de fundo desta sessao; ausente usa o gradiente. */
        imageUrl?: string | null;
        /** Texto alternativo da imagem de fundo, quando ela existe. */
        imageAlt?: string | null;
};

export default function CoverCard({
        cover,
        formattedDate,
        imageUrl = null,
        imageAlt = null,
}: Props): JSX.Element {
        const comImagem = Boolean(imageUrl);

        return (
                <div
                        className={`relative overflow-hidden shadow-2xl rounded-2xl aspect-[3/4] flex flex-col justify-between p-8 ${
                                comImagem
                                        ? "bg-white text-zinc-900"
                                        : "bg-gradient-to-br from-purple-600 to-purple-900 text-white"
                        }`}
                >
                        {comImagem ? (
                                <>
                                        <div
                                                role={imageAlt?.trim() ? "img" : undefined}
                                                aria-label={imageAlt?.trim() || undefined}
                                                aria-hidden={imageAlt?.trim() ? undefined : true}
                                                className="absolute inset-0 bg-cover bg-center"
                                                style={{ backgroundImage: `url(${imageUrl})` }}
                                        />
                                        {/* Veu claro: mantem o texto escuro legivel sobre foto clara ou escura. */}
                                        <div aria-hidden="true" className="absolute inset-0 bg-white/70" />
                                </>
                        ) : null}

                        <div className="relative flex-1 flex items-center justify-center text-center">
                                <h1 className={`text-4xl font-bold leading-tight ${titleClassOf(cover)}`}>
                                        {cover.title}
                                </h1>
                        </div>

                        <div className="relative space-y-2">
                                <p className={`text-lg ${authorClassOf(cover)}`}>{cover.author}</p>
                                {formattedDate ? (
                                        <p className="text-sm opacity-80">{formattedDate}</p>
                                ) : null}
                        </div>
                </div>
        );
}
