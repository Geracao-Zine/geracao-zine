"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { HiOutlinePencil } from "react-icons/hi2";
import type { JSX, ReactNode } from "react";
import { useCallback, useEffect, useState } from "react";
import BotaoCompartilhar from "@/components/BotaoCompartilhar";
import { useConfirmar } from "@/components/Confirmar";
import BotaoFavoritar from "@/components/BotaoFavoritar";
import AvisoLogin from "@/components/AvisoLogin";
import BotaoVoltar from "@/components/BotaoVoltar";
import CarrosselDoZine from "@/components/CarrosselDoZine";
import Curtidas from "@/components/Curtidas";
import PaginaDesenhada from "@/components/PaginaDesenhada";
import { useSession } from "@/hooks/useSession";
import { usePaginasDoZine } from "@/hooks/usePaginasDoZine";
import { COVER_PAGE_ID, poemPages, type ZineDraft } from "@/domain";
import {
        alternarFavorito,
        definirVisibilidade,
        draftDoZine,
        obterZine,
        type ZineDaConta,
} from "@/lib/zines/client";
import { curtidasAposDesfavoritar } from "@/lib/zines/curtidas";

type Estado =
        | { fase: "carregando" }
        | { fase: "erro"; motivo: string }
        | { fase: "pronto"; zine: ZineDaConta; draft: ZineDraft };

export default function LerZinePage(): JSX.Element {
        const { id } = useParams<{ id: string }>();
        const { sessao } = useSession();
        const confirmar = useConfirmar();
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
                                        ? {
                                                        ...atual,
                                                        zine: {
                                                                ...atual.zine,
                                                                favorited: resultado.favorited,
                                                                likesCount:
                                                                        resultado.likesCount ??
                                                                        curtidasAposDesfavoritar(atual.zine.likesCount),
                                                        },
                                                }
                                        : atual
                        );
                });
        }, [estado, sessao.status]);

        const publicarParaCompartilhar = useCallback(async (): Promise<boolean> => {
                if (estado.fase !== "pronto") {
                        return false;
                }

                const confirmado = await confirmar({
                        titulo: `Divulgar “${estado.zine.title}” na biblioteca pública?`,
                        descricao: "Qualquer pessoa com o link vai poder ler.",
                        confirmar: "Divulgar",
                });

                if (!confirmado) {
                        return false;
                }

                setOcupado(true);
                setAviso(null);

                const resultado = await definirVisibilidade(estado.zine.id, "public");

                setOcupado(false);

                if (!resultado.ok) {
                        setAviso(resultado.motivo);
                        return false;
                }

                setEstado((atual) =>
                        atual.fase === "pronto"
                                ? {
                                                ...atual,
                                                zine: {
                                                        ...atual.zine,
                                                        visibility: resultado.zine.visibility,
                                                        slug: resultado.zine.slug,
                                                },
                                        }
                                : atual
                );

                return true;
        }, [confirmar, estado]);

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
                                                <BotaoVoltar destino="/#biblioteca" rotulo="Voltar para a biblioteca" />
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
                                                <BotaoVoltar destino="/#biblioteca" rotulo="Voltar para a biblioteca" />
                                                <div>
                                                        <h1 className="text-3xl font-bold">{zine.title}</h1>
                                                        <p className="text-sm text-[var(--muted)]">
                                                                {zine.author.name ?? "Autor sem nome"}
                                                        </p>
                                                </div>
                                        </div>

                                        {zine.mine ? (
                                                <Link
                                                        href={`/Editor?zine=${zine.id}`}
                                                        title={`Editar ${zine.title}`}
                                                        aria-label={`Editar ${zine.title}`}
                                                        className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-[var(--purple-dark)] text-white transition hover:opacity-90"
                                                        data-testid="editar-zine"
                                                >
                                                        <HiOutlinePencil aria-hidden className="h-5 w-5" />
                                                </Link>
                                        ) : null}
                                </div>

                                {aviso ? (
                                        <p role="alert" className="mb-6 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
                                                {aviso}
                                        </p>
                                ) : null}

                                <LeituraDoZine
                                        draft={draft}
                                        poems={poems}
                                        zineId={zine.id}
                                        acoes={
                                                <>
                                                        {zine.mine ? (
                                                                <Curtidas total={zine.likesCount} compacto />
                                                        ) : (
                                                                <BotaoFavoritar
                                                                        favoritado={zine.favorited}
                                                                        disabled={ocupado}
                                                                        total={zine.likesCount}
                                                                        onToggle={favoritar}
                                                                />
                                                        )}
                                                        <BotaoCompartilhar
                                                                zineId={zine.id}
                                                                titulo={zine.title}
                                                                autor={zine.author.name}
                                                                publico={zine.visibility === "public"}
                                                                onPublicar={
                                                                        zine.mine && zine.visibility !== "public"
                                                                                ? publicarParaCompartilhar
                                                                                : undefined
                                                                }
                                                        />
                                                </>
                                        }
                                />
                        </div>

                        {pedindoLogin ? <AvisoLogin onFechar={() => setPedindoLogin(false)} /> : null}
                </main>
        );
}

/**
 * Leitura do zine salvo, pagina a pagina.
 *
 * Componente proprio porque a medicao das paginas depende das fontes: um hook
 * no corpo da pagina rodaria depois do retorno antecipado das fases de
 * carregamento e erro.
 *
 * A capa e a primeira pagina do carrossel. Antes ela era um cartao roxo menor
 * acima de uma grade de paginas brancas, e a leitura trocava de ritmo no meio;
 * agora toda pagina ocupa o mesmo palco.
 */
function LeituraDoZine({
        poems,
        draft,
        zineId,
        acoes,
}: {
        poems: ReturnType<typeof poemPages>;
        draft: ZineDraft;
        zineId: string;
        acoes: ReactNode;
}): JSX.Element {
        const paginas = usePaginasDoZine(
                draft.cover,
                poems,
                draft.format,
                draft.safetyMargin,
                draft.pageNumbers,
                draft.background,
                draft.images,
                draft.images[COVER_PAGE_ID] ?? null
        );

        if (poems.length === 0) {
                return (
                        <div className="flex flex-col items-center gap-4">
                                <p className="text-center text-[var(--muted)]">Este zine ainda nao tem poesias.</p>
                                <div className="flex items-center gap-2">{acoes}</div>
                        </div>
                );
        }

        // A capa sempre existe, entao lista vazia aqui e a medicao ainda em curso.
        if (paginas.length === 0) {
                return (
                        <div className="flex flex-col items-center gap-4">
                                <p className="text-sm text-[var(--muted)]">Carregando pré-visualização...</p>
                                <div className="flex items-center gap-2">{acoes}</div>
                        </div>
                );
        }

        return (
                <CarrosselDoZine
                        label={`Paginas de ${draft.cover.title || "zine"}`}
                        pages={paginas.map((pagina) => pagina.label)}
                        acoes={acoes}
                >
                        {paginas.map((pagina) => (
                                <PaginaDesenhada
                                        key={pagina.key}
                                        layout={pagina.layout}
                                        label={pagina.label}
                                        font={pagina.font}
                                        image={pagina.image}
                                        zineId={zineId}
                                        semBordaInferior
                                />
                        ))}
                </CarrosselDoZine>
        );
}
