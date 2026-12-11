"use client";

import type { JSX } from "react";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import ZineCard from "@/components/ZineCard";
import AvisoLogin from "@/components/AvisoLogin";
import FiltrosDaBiblioteca from "@/components/FiltrosDaBiblioteca";
import LibraryNav, { ehDaConta, isAba, type Aba } from "@/components/LibraryNav";
import { useSession } from "@/hooks/useSession";
import { useConfirmar } from "@/components/Confirmar";
import {
	alternarFavorito,
	definirVisibilidade,
	excluirZine,
	listarBiblioteca,
	listarFavoritos,
	listarZinesDaConta,
	type ZineDaConta,
} from "@/lib/zines/client";
import { curtidasAposDesfavoritar } from "@/lib/zines/curtidas";
import { filtrarZines, TODAS_AS_DOBRAS, type FiltroDeDobra } from "@/lib/zines/filtro-biblioteca";

const VAZIO: Record<Aba, string> = {
        biblioteca: "Ainda nao ha zines de outras pessoas na biblioteca. Os seus ficam em Meus.",
        meus: "Voce ainda nao tem zines. Crie um e ele aparece aqui.",
        favoritos: "Voce ainda nao favoritou nenhum zine.",
};

function BibliotecaConteudo(): JSX.Element {
        const { sessao } = useSession();
        // `null` enquanto nao sabemos: o menu desenha o esqueleto e nao oferece
        // "Meus"/"Favoritos" a quem talvez nem tenha conta.
        const autenticado =
        	sessao.status === "autenticado"
        		? true
        		: sessao.status === "anonimo"
        			? false
        			: null;

        const confirmar = useConfirmar();

        // A aba mora na URL: a home chega como `/?aba=meus` e trocar de aba
        // reescreve a query. Sem estado paralelo, link e tela nunca divergem, e
        // voltar pelo historico cai na aba certa.
        const busca = useSearchParams();
        const roteador = useRouter();
        const abaDaUrl = busca.get("aba");
        const pedida: Aba = isAba(abaDaUrl) ? abaDaUrl : "biblioteca";

        // Visitante que chega com `?aba=meus` (link salvo, historico) cairia numa aba
        // que o menu nao oferece a ele. Enquanto a sessao carrega a aba pedida fica,
        // para quem esta logado nao ver a lista piscar na biblioteca antes de entrar.
        const semConta = sessao.status === "anonimo" && ehDaConta(pedida);
        const aba: Aba = semConta ? "biblioteca" : pedida;

        const setAba = useCallback(
                (proxima: Aba): void => {
                        const destino =
                                proxima === "biblioteca" ? "/#biblioteca" : `/?aba=${proxima}#biblioteca`;
                        roteador.replace(destino, { scroll: false });
                },
                [roteador]
        );
        const [zines, setZines] = useState<ZineDaConta[]>([]);
        const [termo, setTermo] = useState("");
        const [dobra, setDobra] = useState<FiltroDeDobra>(TODAS_AS_DOBRAS);
        const [erro, setErro] = useState<string | null>(null);
        const [ocupado, setOcupado] = useState<string | null>(null);
        // Visitante que clica no coracao nao pode receber "sua sessao expirou": ele
        // nunca entrou. O modal explica isso e oferece o login.
        const [pedindoLogin, setPedindoLogin] = useState(false);

        // A sessao chega depois da primeira pintura. Sem esperar por ela, a aba
        // "Meus zines" apareceria vazia para quem esta logado.
        const pronto = sessao.status !== "carregando" && sessao.status !== "indisponivel";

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
                // Sem sessao a API responderia 401 e a tela diria "sua sessao
                // expirou", o que e falso para quem nunca entrou.
                if (sessao.status !== "autenticado") {
                        setPedindoLogin(true);
                        return;
                }

                setOcupado(zine.id);
                setErro(null);

                void alternarFavorito(zine.id, !zine.favorited).then((resultado) => {
                        setOcupado(null);

                        if (!resultado.ok) {
                                // Sessao que venceu entre o clique e a resposta.
                                if (resultado.codigo === "nao_autenticado" || resultado.codigo === "sessao_invalida") {
                                        setPedindoLogin(true);
                                        return;
                                }

                                setErro(resultado.motivo);
                                return;
                        }

                        setZines((atuais) => {
                                const atualizados = atuais.map((item) =>
                                        item.id === zine.id
                                                ? {
                                                                ...item,
                                                                favorited: resultado.favorited,
                                                                likesCount:
                                                                        resultado.likesCount ??
                                                                        curtidasAposDesfavoritar(item.likesCount),
                                                        }
                                                : item
                                );

                                // Na aba de favoritos, desfavoritar tira o zine da lista:
                                // deixa-lo ali com o coracao apagado confunde a lista.
                                return aba === "favoritos"
                                        ? atualizados.filter((item) => item.favorited)
                                        : atualizados;
                        });
                });
        }, [aba, sessao.status]);

        const mudarVisibilidade = useCallback(
                async (zine: ZineDaConta, visibility: "private" | "public"): Promise<void> => {
                        // Divulgar tira o zine do privado e o poe na biblioteca de todo
                        // mundo, com link proprio. Voltar a privar nao desfaz uma copia
                        // ja vista, entao a confirmacao vem antes de publicar.
                        if (visibility === "public") {
                                const confirmado = await confirmar({
                                        titulo: `Divulgar “${zine.title}” na biblioteca pública?`,
                                        descricao: "Qualquer pessoa com o link vai poder ler.",
                                        confirmar: "Divulgar",
                                });

                                if (!confirmado) {
                                        return;
                                }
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
                [confirmar]
        );

        const excluir = useCallback(
                async (zine: ZineDaConta): Promise<void> => {
                        // Excluir nao tem desfazer: a confirmacao vem antes de qualquer
                        // requisicao, e o zine so sai da lista depois do 204 da API.
                        const confirmado = await confirmar({
                                titulo: `Excluir “${zine.title}” da sua conta?`,
                                descricao: "Esta ação não pode ser desfeita.",
                                confirmar: "Excluir",
                                perigoso: true,
                        });

                        if (!confirmado) {
                                return;
                        }

                        setOcupado(zine.id);
                        setErro(null);

                        void excluirZine(zine.id).then((resultado) => {
                                setOcupado(null);

                                if (!resultado.ok) {
                                        setErro(resultado.motivo);
                                        return;
                                }

                                setZines((atuais) => atuais.filter((item) => item.id !== zine.id));
                        });
                },
                [confirmar]
        );

        // A aba nunca e da conta sem sessao (ver `semConta`), entao a mensagem
        // vazia e sempre a da propria lista: nao ha mais "entre para ver". Na
        // biblioteca, o visitante nao tem "Meus" para onde mandar os proprios.
        const mensagemVazia =
                aba === "biblioteca" && autenticado === false
                        ? "Ninguem divulgou um zine ainda. Seja a primeira pessoa."
                        : VAZIO[aba];

        const visiveis = useMemo(
                () => (aba === "biblioteca" ? filtrarZines(zines, termo, dobra) : zines),
                [aba, zines, termo, dobra]
        );
        const limparFiltros = useCallback((): void => {
                setTermo("");
                setDobra(TODAS_AS_DOBRAS);
        }, []);

        return (
                <div className="mx-auto max-w-6xl px-6">
                        <div className="mb-8 flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
                                <div>
                                        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">
                                                Leitura
                                        </p>
                                        <h2 className="mt-1 text-3xl font-bold md:text-4xl">
                                                Biblioteca de <span className="text-[var(--accent)]">Zines</span>
                                        </h2>
                                </div>
                                <p className="max-w-sm text-sm text-[var(--muted)] md:text-right">
                                        Leia, salve e compartilhe zines independentes.
                                </p>
                        </div>

                        <div className="mb-8">
                                <LibraryNav aba={aba} onSelect={setAba} autenticado={autenticado} />
                        </div>

                        {aba === "biblioteca" && !carregando && zines.length > 0 ? (
                                <FiltrosDaBiblioteca
                                        termo={termo}
                                        dobra={dobra}
                                        total={visiveis.length}
                                        onTermo={setTermo}
                                        onDobra={setDobra}
                                        onLimpar={limparFiltros}
                                />
                        ) : null}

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
                                <div className="text-center">
                                        <p className="text-[var(--muted)]">{mensagemVazia}</p>
                                        {aba === "meus" ? (
                                                <Link
                                                        href="/Create"
                                                        className="mt-4 inline-flex rounded-full bg-[var(--purple-dark)] px-6 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
                                                >
                                                        Criar meu primeiro zine
                                                </Link>
                                        ) : null}
                                </div>
                        ) : visiveis.length === 0 ? (
                                <div className="text-center">
                                        <p className="text-[var(--muted)]">
                                                Nenhum zine combina com a busca ou com a dobra escolhida.
                                        </p>
                                        <button
                                                type="button"
                                                onClick={limparFiltros}
                                                className="mt-4 rounded-full border border-[var(--purple-dark)] px-6 py-2.5 text-sm font-semibold text-[var(--purple-dark)] transition hover:bg-[var(--purple-dark)] hover:text-white dark:border-[var(--accent)] dark:text-[var(--accent)] dark:hover:bg-[var(--accent)] dark:hover:text-[#0D0D0D]"
                                        >
                                                Limpar filtros
                                        </button>
                                </div>
                        ) : (
                                <div className={`grid gap-4 sm:gap-6 ${aba === "meus" ? "sm:grid-cols-2 md:grid-cols-3" : "grid-cols-2 md:grid-cols-3 lg:grid-cols-4"}`}>
                                        {visiveis.map((zine) => (
                                                <ZineCard
                                                        key={zine.id}
                                                        zine={zine}
                                                        ocupado={ocupado === zine.id}
                                                        onVisibilidade={zine.mine ? mudarVisibilidade : undefined}
                                                        onExcluir={zine.mine ? excluir : undefined}
                                                        onFavoritar={zine.mine ? undefined : trocarFavorito}
                                                />
                                        ))}
                                </div>
                        )}

                        {pedindoLogin ? <AvisoLogin onFechar={() => setPedindoLogin(false)} /> : null}
                </div>
        );
}

/**
 * Biblioteca da home.
 *
 * `useSearchParams` suspende ate a query estar disponivel; o Suspense fica
 * dentro da propria secao para a home continuar estatica.
 */
export default function BibliotecaDaHome(): JSX.Element {
        return (
                <section id="biblioteca" className="scroll-mt-24 bg-[var(--surface)] py-14 md:py-20">
                        <Suspense
                                fallback={
                                        <p className="text-center text-[var(--muted)]">Carregando biblioteca…</p>
                                }
                        >
                                <BibliotecaConteudo />
                        </Suspense>
                </section>
        );
}
