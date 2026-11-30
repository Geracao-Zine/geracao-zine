"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import type { JSX } from "react";
import { useCallback, useEffect, useState } from "react";
import BotaoFavoritar from "@/components/BotaoFavoritar";
import AvisoLogin from "@/components/AvisoLogin";
import BotaoVoltar from "@/components/BotaoVoltar";
import CoverCard from "@/components/CoverCard";
import PoemPreview from "@/components/PoemPreview";
import { useSession } from "@/hooks/useSession";
import { usePreviewPageStarts } from "@/hooks/usePreviewPageStarts";
import { formatIsoDate, poemPages, type ZineDraft } from "@/domain";
import {
        alternarFavorito,
        draftDoZine,
        obterZine,
        type ZineDaConta,
} from "@/lib/zines/client";

type Estado =
        | { fase: "carregando" }
        | { fase: "erro"; motivo: string }
        | { fase: "pronto"; zine: ZineDaConta; draft: ZineDraft };

export default function LerZinePage(): JSX.Element {
        const { id } = useParams<{ id: string }>();
        const { sessao } = useSession();
        const [estado, setEstado] = useState<Estado>({ fase: "carregando" });
        const [ocupado, setOcupado] = useState(false);
        const [aviso, setAviso] = useState<string | null>(null);
        // Visitante que clica no coracao nao pode receber "sua sessao expirou": ele
        // nunca entrou. O modal explica isso e oferece o login.
        const [pedindoLogin, setPedindoLogin] = useState(false);

        useEffect(() => {
                let vivo = true;

                void obterZine(id).then((resultado) => {
                        if (!vivo) {
                                return;
                        }

                        if (!resultado.ok) {
                                setEstado({ fase: "erro", motivo: resultado.motivo });
                                return;
                        }

                        const draft = draftDoZine(resultado.zine);

                        if (!draft) {
                                setEstado({ fase: "erro", motivo: "Este zine nao pode ser exibido." });
                                return;
                        }

                        setEstado({ fase: "pronto", zine: resultado.zine, draft });
                });

                return () => {
                        vivo = false;
                };
        }, [id]);

        const favoritar = useCallback((): void => {
                if (estado.fase !== "pronto") {
                        return;
                }

                // Sem sessao a API responderia 401 e a tela diria "sua sessao
                // expirou", o que e falso para quem nunca entrou.
                if (sessao.status !== "autenticado") {
                        setPedindoLogin(true);
                        return;
                }

                setOcupado(true);
                setAviso(null);

                void alternarFavorito(estado.zine.id, !estado.zine.favorited).then((resultado) => {
                        setOcupado(false);

                        if (!resultado.ok) {
                                // Sessao que venceu entre o clique e a resposta.
                                if (resultado.codigo === "nao_autenticado" || resultado.codigo === "sessao_invalida") {
                                        setPedindoLogin(true);
                                        return;
                                }

                                setAviso(resultado.motivo);
                                return;
                        }

                        setEstado((atual) =>
                                atual.fase === "pronto"
                                        ? { ...atual, zine: { ...atual.zine, favorited: resultado.favorited } }
                                        : atual
                        );
                });
        }, [estado, sessao.status]);

        if (estado.fase === "carregando") {
                return (
                        <main className="min-h-[var(--altura-conteudo)] px-6 py-20">
                                <p className="text-center text-[var(--muted)]">Carregando…</p>
                        </main>
                );
        }

        if (estado.fase === "erro") {
                return (
                        <main className="min-h-[var(--altura-conteudo)] px-6 py-20">
                                <div className="mx-auto max-w-xl text-center">
                                        <p role="alert" className="mb-6 text-[var(--foreground)]">
                                                {estado.motivo}
                                        </p>
                                        <div className="flex justify-center">
                                                <BotaoVoltar destino="/Library" rotulo="Voltar para a biblioteca" />
                                        </div>
                                </div>
                        </main>
                );
        }

        const { zine, draft } = estado;
        const poems = poemPages(draft.doc);

        return (
                <main className="min-h-[var(--altura-conteudo)] bg-[var(--background)] px-6 py-16 text-[var(--foreground)]">
                        <div className="mx-auto max-w-4xl">
                                <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
                                        <div className="flex items-center gap-3">
                                                <BotaoVoltar destino="/Library" rotulo="Voltar para a biblioteca" />
                                                <div>
                                                        <h1 className="text-3xl font-bold">{zine.title}</h1>
                                                        <p className="text-sm text-[var(--muted)]">
                                                                {zine.author.name ?? "Autor sem nome"}
                                                        </p>
                                                </div>
                                        </div>

                                        <div className="flex flex-wrap gap-2">
                                                {zine.mine ? (
                                                        <Link
                                                                href={`/Editor?zine=${zine.id}`}
                                                                className="rounded-md bg-[var(--purple-dark)] px-4 py-2 text-sm font-medium text-white"
                                                        >
                                                                Editar
                                                        </Link>
                                                ) : (
                                                        <BotaoFavoritar favoritado={zine.favorited} disabled={ocupado} onToggle={favoritar} />
                                                )}
                                        </div>
                                </div>

                                {aviso ? (
                                        <p role="alert" className="mb-6 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
                                                {aviso}
                                        </p>
                                ) : null}

                                <div className="mb-12 grid gap-8 sm:grid-cols-2">
                                        <div className="mx-auto w-full max-w-xs">
                                                <CoverCard cover={draft.cover} formattedDate={formatIsoDate(draft.cover.date)} />
                                        </div>
                                </div>

                                <GradeDePoesias poems={poems} draft={draft} />
                        </div>

                        {pedindoLogin ? <AvisoLogin onFechar={() => setPedindoLogin(false)} /> : null}
                </main>
        );
}

/**
 * Grade de leitura das poesias do zine salvo.
 *
 * Componente proprio porque a numeracao depende de medir todas as poesias: um
 * hook no corpo da pagina rodaria depois do retorno antecipado das fases de
 * carregamento e erro.
 */
function GradeDePoesias({
        poems,
        draft,
}: {
        poems: ReturnType<typeof poemPages>;
        draft: ZineDraft;
}): JSX.Element {
        const starts = usePreviewPageStarts(
                poems,
                draft.cover.titleFont,
                draft.format,
                draft.safetyMargin,
                {},
                draft.pageNumbers
        );

        if (poems.length === 0) {
                return (
                        <p className="text-center text-[var(--muted)]">Este zine ainda nao tem poesias.</p>
                );
        }

        return (
                <div className="grid gap-10 md:grid-cols-2">
                        {poems.map((poem, index) => (
                                <PoemPreview
                                        key={poem.id}
                                        title={poem.title}
                                        subtitle={poem.subtitle}
                                        date={formatIsoDate(poem.date)}
                                        body={poem.body}
                                        blocks={poem.blocks}
                                        shapes={poem.shapes}
                                        font={draft.cover.titleFont}
                                        format={draft.format}
                                        safetyMargin={draft.safetyMargin}
                                        pageNumbers={draft.pageNumbers}
                                        firstPage={starts[index] ?? 1}
                                        image={null}
                                />
                        ))}
                </div>
        );
}
