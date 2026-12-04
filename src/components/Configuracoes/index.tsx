"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type JSX } from "react";
import {
        HiOutlineArrowRight,
        HiOutlineDocumentText,
        HiOutlinePauseCircle,
        HiOutlinePencil,
        HiOutlineShieldCheck,
        HiOutlineTrash,
} from "react-icons/hi2";
import AvatarDoUsuario from "@/components/AvatarDoUsuario";
import BotaoEntrar from "@/components/BotaoEntrar";
import BotaoVoltar from "@/components/BotaoVoltar";
import ModalConfirmacaoConta, { type AcaoDaConta } from "@/components/ModalConfirmacaoConta";
import { useSession } from "@/hooks/useSession";
import { excluirConta, inativarConta } from "@/lib/auth/client";
import { obterPerfilProprio, salvarPerfil, type PerfilProprio } from "@/lib/zines/client";
import type { PublicUser } from "@/lib/auth/users";

type EstadoDoPerfil =
        | { fase: "carregando" }
        | { fase: "erro"; motivo: string }
        | { fase: "pronto"; perfil: PerfilProprio };

const CARTAO = "rounded-2xl border border-zinc-300 bg-[var(--surface)] p-6 shadow-sm dark:border-zinc-700";
const LINK_DE_ACAO =
        "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full border border-zinc-400 px-4 py-2 text-sm font-semibold text-[var(--foreground)] transition-colors hover:border-[var(--purple-dark)] hover:text-[var(--purple-dark)] dark:border-zinc-600";

function Cabecalho(): JSX.Element {
        return (
                <header className="mb-10 flex items-start gap-4">
                        <BotaoVoltar destino="/" rotulo="Voltar para a página inicial" />
                        <div>
                                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
                                        Sua conta
                                </p>
                                <h1 className="mt-1 text-3xl font-bold md:text-4xl">Configurações</h1>
                                <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--muted)]">
                                        Ajuste o perfil público, consulte seus dados de conta e acesse os documentos legais.
                                </p>
                        </div>
                </header>
        );
}

function ConfiguracoesDaConta({ user }: { user: PublicUser }): JSX.Element {
        const roteador = useRouter();
        const { desconectar } = useSession();
        const [estado, setEstado] = useState<EstadoDoPerfil>({ fase: "carregando" });
        const [salvando, setSalvando] = useState(false);
        const [erro, setErro] = useState<string | null>(null);
        const [acaoDaConta, setAcaoDaConta] = useState<AcaoDaConta | null>(null);
        const [processandoConta, setProcessandoConta] = useState(false);
        const [erroDaConta, setErroDaConta] = useState<string | null>(null);

        useEffect(() => {
                let vivo = true;

                void obterPerfilProprio().then((resultado) => {
                        if (!vivo) {
                                return;
                        }

                        setEstado(
                                resultado.ok
                                        ? { fase: "pronto", perfil: resultado.perfil }
                                        : { fase: "erro", motivo: resultado.motivo }
                        );
                });

                return () => {
                        vivo = false;
                };
        }, []);

        const alternarPublico = async (): Promise<void> => {
                if (estado.fase !== "pronto" || salvando) {
                        return;
                }

                setSalvando(true);
                setErro(null);

                const resultado = await salvarPerfil({ profilePublic: !estado.perfil.profilePublic });

                if (resultado.ok) {
                        setEstado({ fase: "pronto", perfil: resultado.perfil });
                } else {
                        setErro(resultado.motivo);
                }

                setSalvando(false);
        };

        const abrirAcaoDaConta = (acao: AcaoDaConta): void => {
                setErroDaConta(null);
                setAcaoDaConta(acao);
        };

        const cancelarAcaoDaConta = (): void => {
                if (processandoConta) {
                        return;
                }

                setAcaoDaConta(null);
                setErroDaConta(null);
        };

        const confirmarAcaoDaConta = async (): Promise<void> => {
                if (!acaoDaConta || processandoConta) {
                        return;
                }

                setProcessandoConta(true);
                setErroDaConta(null);

                const resultado =
                        acaoDaConta === "inativar" ? await inativarConta() : await excluirConta();

                if (!resultado.ok) {
                        setErroDaConta(resultado.motivo);
                        setProcessandoConta(false);
                        return;
                }

                setAcaoDaConta(null);
                await desconectar();
                roteador.push("/");
        };

        const nome = user.name?.trim() || user.email;
        const publico = estado.fase === "pronto" ? estado.perfil.profilePublic : false;

        return (
                <>
                        <section aria-labelledby="config-conta" className={`${CARTAO} mb-6`} data-testid="config-conta">
                                <div className="flex flex-wrap items-center gap-4">
                                        <AvatarDoUsuario user={user} className="h-16 w-16 text-xl" />
                                        <div className="min-w-0 flex-1">
                                                <h2 id="config-conta" className="truncate text-xl font-bold">
                                                        {nome}
                                                </h2>
                                                <p className="truncate text-sm text-[var(--muted)]">{user.email}</p>
                                        </div>
                                        <Link
                                                href="/Perfil/editar"
                                                className={`${LINK_DE_ACAO} w-full justify-center sm:w-auto`}
                                        >
                                                <HiOutlinePencil aria-hidden className="h-4 w-4" />
                                                Editar perfil
                                        </Link>
                                </div>
                                <p className="mt-4 text-sm leading-relaxed text-[var(--muted)]">
                                        Nome, foto e e-mail vêm da sua conta Google. O nome de exibição, o @ e a bio
                                        são editados no perfil.
                                </p>
                        </section>

                        <section aria-labelledby="config-privacidade" className={`${CARTAO} mb-6`}>
                                <div className="flex items-start gap-3">
                                        <HiOutlineShieldCheck
                                                aria-hidden
                                                className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]"
                                        />
                                        <div className="min-w-0 flex-1">
                                                <h2 id="config-privacidade" className="text-lg font-bold">
                                                        Privacidade
                                                </h2>
                                                <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">
                                                        Com o perfil público desligado, só você vê sua página de autor.
                                                        Seus zines públicos continuam acessíveis pelo link.
                                                </p>
                                        </div>
                                </div>

                                <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-zinc-200 p-4 dark:border-zinc-700">
                                        <div>
                                                <p className="font-semibold">Perfil público</p>
                                                <p className="text-sm text-[var(--muted)]">
                                                        {estado.fase === "carregando"
                                                                ? "Carregando…"
                                                                : estado.fase === "erro"
                                                                        ? estado.motivo
                                                                        : publico
                                                                                ? "Seu perfil pode ser encontrado por outras pessoas."
                                                                                : "Seu perfil está visível apenas para você."}
                                                </p>
                                        </div>

                                        {estado.fase === "pronto" ? (
                                                <button
                                                        type="button"
                                                        role="switch"
                                                        aria-checked={publico}
                                                        aria-label="Perfil público"
                                                        onClick={() => void alternarPublico()}
                                                        disabled={salvando}
                                                        className={`
                                                                relative h-7 w-12 shrink-0 rounded-full transition-colors
                                                                disabled:cursor-not-allowed disabled:opacity-60
                                                                ${publico ? "bg-[var(--accent-solid)]" : "bg-zinc-300 dark:bg-zinc-700"}
                                                        `}
                                                        data-testid="toggle-perfil-publico"
                                                >
                                                        <span
                                                                aria-hidden
                                                                className={`
                                                                        absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition-transform
                                                                        ${publico ? "left-6" : "left-1"}
                                                                `}
                                                        />
                                                </button>
                                        ) : null}
                                </div>

                                {erro ? (
                                        <p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">
                                                {erro}
                                        </p>
                                ) : null}
                        </section>

                        <section
                                aria-labelledby="config-opcoes"
                                className={`${CARTAO} mb-6 border-[var(--orange)]/40`}
                                data-testid="config-opcoes-conta"
                        >
                                <div className="flex items-start gap-3">
                                        <HiOutlinePauseCircle
                                                aria-hidden
                                                className="mt-0.5 h-5 w-5 shrink-0 text-[var(--orange)]"
                                        />
                                        <div className="min-w-0">
                                                <h2 id="config-opcoes" className="text-lg font-bold">
                                                        Conta
                                                </h2>
                                                <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">
                                                        Pause a conta temporariamente ou apague tudo de forma definitiva.
                                                </p>
                                        </div>
                                </div>

                                <div className="mt-4 divide-y divide-zinc-200 dark:divide-zinc-700">
                                        <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                                                <div className="min-w-0">
                                                        <p className="font-semibold">Inativar conta</p>
                                                        <p className="mt-1 text-sm text-[var(--muted)]">
                                                                Some da biblioteca e do perfil público. Seus dados ficam
                                                                guardados e você pode reativar entrando novamente.
                                                        </p>
                                                </div>
                                                <button
                                                        type="button"
                                                        onClick={() => abrirAcaoDaConta("inativar")}
                                                        className={`${LINK_DE_ACAO} w-full justify-center sm:w-auto`}
                                                        data-testid="botao-inativar-conta"
                                                >
                                                        <HiOutlinePauseCircle aria-hidden className="h-4 w-4" />
                                                        Inativar conta
                                                </button>
                                        </div>

                                        <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                                                <div className="min-w-0">
                                                        <p className="font-semibold">Excluir conta</p>
                                                        <p className="mt-1 text-sm text-[var(--muted)]">
                                                                Desativa definitivamente a conta e todos os zines. Eles
                                                                somem da plataforma e não podem ser reativados pelo login.
                                                        </p>
                                                </div>
                                                <button
                                                        type="button"
                                                        onClick={() => abrirAcaoDaConta("excluir")}
                                                        className="inline-flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-full border border-[var(--orange)] px-4 py-2 text-sm font-semibold text-[var(--orange)] transition-colors hover:bg-[var(--orange)] hover:text-white sm:w-auto"
                                                        data-testid="botao-excluir-conta"
                                                >
                                                        <HiOutlineTrash aria-hidden className="h-4 w-4" />
                                                        Excluir conta
                                                </button>
                                        </div>
                                </div>
                        </section>

                        <section aria-labelledby="config-documentos" className={CARTAO}>
                                <div className="flex items-start gap-3">
                                        <HiOutlineDocumentText
                                                aria-hidden
                                                className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]"
                                        />
                                        <div>
                                                <h2 id="config-documentos" className="text-lg font-bold">
                                                        Documentos
                                                </h2>
                                                <p className="mt-1 text-sm text-[var(--muted)]">
                                                        Consulte as regras da plataforma e como seus dados são tratados.
                                                </p>
                                        </div>
                                </div>

                                <div className="mt-4 divide-y divide-zinc-200 dark:divide-zinc-700">
                                        <Link
                                                href="/termos"
                                                className="flex items-center justify-between gap-4 py-3 text-sm font-semibold transition-colors hover:text-[var(--accent)]"
                                        >
                                                Termos de Uso
                                                <HiOutlineArrowRight aria-hidden className="h-4 w-4" />
                                        </Link>
                                        <Link
                                                href="/privacidade"
                                                className="flex items-center justify-between gap-4 py-3 text-sm font-semibold transition-colors hover:text-[var(--accent)]"
                                        >
                                                Política de Privacidade
                                                <HiOutlineArrowRight aria-hidden className="h-4 w-4" />
                                        </Link>
                                </div>
                        </section>

                        <ModalConfirmacaoConta
                                aberto={acaoDaConta !== null}
                                tipo={acaoDaConta ?? "inativar"}
                                ocupado={processandoConta}
                                erro={erroDaConta}
                                onCancelar={cancelarAcaoDaConta}
                                onConfirmar={() => void confirmarAcaoDaConta()}
                        />
                </>
        );
}

/**
 * Tela de configurações da conta.
 *
 * A rota e publica, mas o conteudo de conta so aparece com sessao. Quem chegou
 * por link direto recebe o login em vez de uma tela vazia.
 */
export default function ConfiguracoesConteudo(): JSX.Element {
        const { sessao, recarregar } = useSession();

        return (
                <main
                        className="min-h-[var(--altura-conteudo)] bg-[var(--background)] px-6 py-16 text-[var(--foreground)]"
                        data-testid="pagina-configuracoes"
                >
                        <div className="mx-auto max-w-3xl">
                                <Cabecalho />

                                {sessao.status === "carregando" ? (
                                        <p className="text-center text-[var(--muted)]">Carregando…</p>
                                ) : sessao.status === "autenticado" ? (
                                        <ConfiguracoesDaConta user={sessao.user} />
                                ) : sessao.status === "indisponivel" ? (
                                        <section className={`${CARTAO} text-center`}>
                                                <p role="alert" className="font-semibold">
                                                        Não foi possível carregar sua conta agora.
                                                </p>
                                                <button
                                                        type="button"
                                                        onClick={recarregar}
                                                        className={`${LINK_DE_ACAO} mt-5`}
                                                >
                                                        Tentar novamente
                                                </button>
                                        </section>
                                ) : (
                                        <section className={`${CARTAO} text-center`}>
                                                <h2 className="text-xl font-bold">Entre para acessar as configurações</h2>
                                                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--muted)]">
                                                        Sua conta guarda o perfil, os zines e os favoritos. Entre com o
                                                        Google para ajustar o que aparece para outras pessoas.
                                                </p>
                                                <div className="mt-6 flex justify-center">
                                                        <BotaoEntrar />
                                                </div>
                                        </section>
                                )}
                        </div>
                </main>
        );
}
