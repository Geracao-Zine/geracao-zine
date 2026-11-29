"use client";

import type { JSX } from "react";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import ZineCard from "@/components/ZineCard";
import LibraryNav, { isAba, type Aba } from "@/components/LibraryNav";
import { useSecoesDaBarra } from "@/components/BarraInferior/secoes";
import { useSession } from "@/hooks/useSession";
import {
	alternarFavorito,
	definirVisibilidade,
	listarBiblioteca,
	listarFavoritos,
	listarZinesDaConta,
	type ZineDaConta,
} from "@/lib/zines/client";

const VAZIO: Record<Aba, string> = {
        biblioteca: "Ninguem divulgou um zine ainda. Seja a primeira pessoa.",
        meus: "Voce ainda nao tem zines. Crie um e ele aparece aqui.",
        favoritos: "Voce ainda nao favoritou nenhum zine.",
};

const MENSAGEM_SESSAO = "Entre para ver esta lista.";

function LibraryPage(): JSX.Element {
        const { sessao } = useSession();
        const autenticado = sessao.status === "autenticado";

        // A aba mora na URL: o atalho da home chega como `/Library?aba=meus` e
        // trocar de aba reescreve a query. Sem estado paralelo, link e tela nunca
        // divergem, e voltar pelo historico cai na aba certa.
        const busca = useSearchParams();
        const roteador = useRouter();
        const abaDaUrl = busca.get("aba");
        const aba: Aba = isAba(abaDaUrl) ? abaDaUrl : "biblioteca";

        const setAba = useCallback(
                (proxima: Aba): void => {
                        roteador.replace(`/Library?aba=${proxima}`, { scroll: false });
                },
                [roteador]
        );
        const [zines, setZines] = useState<ZineDaConta[]>([]);
        const [erro, setErro] = useState<string | null>(null);
        const [ocupado, setOcupado] = useState<string | null>(null);

        // A sessao chega depois da primeira pintura. Sem esperar por ela, a aba
        // "Meus zines" apareceria vazia para quem esta logado.
        const pronto = sessao.status !== "carregando";

        // `carregado` guarda qual aba ja respondeu. Comparar com a aba atual
        // evita um estado "carregando" separado que precisaria ser ligado e
        // desligado dentro do efeito.
        const [carregado, setCarregado] = useState<Aba | null>(null);
        const carregando = !pronto || carregado !== aba;

        useEffect(() => {
                if (!pronto) {
                        return;
                }

                let vivo = true;

                const pedido =
                        aba === "biblioteca"
                                ? listarBiblioteca()
                                : aba === "favoritos"
                                        ? listarFavoritos()
                                        : listarZinesDaConta();

                void pedido.then((lista) => {
                        if (vivo) {
                                setZines(lista);
                                setCarregado(aba);
                        }
                });

                return () => {
                        vivo = false;
                };
        }, [aba, pronto, autenticado]);

        const trocarFavorito = useCallback((zine: ZineDaConta): void => {
                setOcupado(zine.id);
                setErro(null);

                void alternarFavorito(zine.id, !zine.favorited).then((resultado) => {
                        setOcupado(null);

                        if (!resultado.ok) {
                                setErro(resultado.motivo);
                                return;
                        }

                        setZines((atuais) => {
                                const atualizados = atuais.map((item) =>
                                        item.id === zine.id ? { ...item, favorited: resultado.favorited } : item
                                );

                                // Na aba de favoritos, desfavoritar tira o zine da lista:
                                // deixa-lo ali com o coracao apagado confunde a lista.
                                return aba === "favoritos"
                                        ? atualizados.filter((item) => item.favorited)
                                        : atualizados;
                        });
                });
        }, [aba]);

        const mudarVisibilidade = useCallback(
                (zine: ZineDaConta, visibility: "private" | "public"): void => {
                        // Divulgar tira o zine do privado e o poe na biblioteca de todo
                        // mundo, com link proprio. Voltar a privar nao desfaz uma copia
                        // ja vista, entao a confirmacao vem antes de publicar.
                        if (
                                visibility === "public" &&
                                !window.confirm(
                                        `Divulgar “${zine.title}” na biblioteca publica? Qualquer pessoa com o link vai poder ler.`
                                )
                        ) {
                                return;
                        }

                        setOcupado(zine.id);
                        setErro(null);

                        void definirVisibilidade(zine.id, visibility).then((resultado) => {
                                setOcupado(null);

                                if (!resultado.ok) {
                                        setErro(resultado.motivo);
                                        return;
                                }

                                const atualizado = resultado.zine;

                                setZines((atuais) =>
                                        atuais.map((item) =>
                                                item.id === atualizado.id
                                                        ? { ...item, visibility: atualizado.visibility, slug: atualizado.slug }
                                                        : item
                                        )
                                );
                        });
                },
                []
        );

        // As secoes vao para a barra inferior do celular. O elemento precisa de
        // identidade estavel, senao cada render reescreveria o estado da barra.
        const secoesDaBarra = useMemo(
                () => <LibraryNav aba={aba} onSelect={setAba} />,
                [aba, setAba]
        );
        useSecoesDaBarra(secoesDaBarra);

        const listaVisivel = aba === "biblioteca" || autenticado;
        const mensagemVazia = listaVisivel ? VAZIO[aba] : MENSAGEM_SESSAO;

        return (
                <main className="min-h-[var(--altura-conteudo)] bg-[var(--background)] text-[var(--foreground)]">
                        {/* O padding do fim vem do layout: toda pagina reserva
                            --barra-inferior para a barra fixa do celular. */}
                        <section className="mx-auto max-w-6xl px-6 pt-6 md:pt-20">
                                <div className="mb-12 text-center">
                                        <h1 className="mb-4 text-4xl font-bold md:text-5xl">
                                                Biblioteca de <span className="text-[var(--accent)]">Zines</span>
                                        </h1>
                                        <p className="text-[var(--muted)]">Descubra criações independentes da comunidade.</p>
                                </div>

                                <div className="mb-8 hidden md:block">
                                        <LibraryNav aba={aba} onSelect={setAba} />
                                </div>

                                {erro ? (
                                        <p
                                                role="alert"
                                                className="mx-auto mb-6 max-w-xl rounded-lg bg-red-50 px-4 py-3 text-center text-sm text-red-700"
                                        >
                                                {erro}
                                        </p>
                                ) : null}

                                {carregando ? (
                                        <p className="text-center text-[var(--muted)]">Carregando…</p>
                                ) : zines.length === 0 ? (
                                        <p className="text-center text-[var(--muted)]">{mensagemVazia}</p>
                                ) : (
                                        <div className="grid gap-8 sm:grid-cols-2 md:grid-cols-3">
                                                {zines.map((zine) => (
                                                        <ZineCard
                                                                key={zine.id}
                                                                zine={zine}
                                                                ocupado={ocupado === zine.id}
                                                                onVisibilidade={zine.mine ? mudarVisibilidade : undefined}
                                                                onFavoritar={zine.mine ? undefined : trocarFavorito}
                                                        />
                                                ))}
                                        </div>
                                )}
                        </section>
                </main>
        );
}

/**
 * `useSearchParams` suspende ate a query estar disponivel; sem este limite o
 * build falha pedindo que a pagina inteira vire dinamica.
 */
export default function LibraryPageWrapper(): JSX.Element {
        return (
                <Suspense fallback={<main className="min-h-[var(--altura-conteudo)] bg-[var(--background)]" />}>
                        <LibraryPage />
                </Suspense>
        );
}
