import type { Metadata } from "next";
import Link from "next/link";
import { APOIO } from "@/lib/apoio";

export const metadata: Metadata = {
        title: "Apoie · Geração Zine",
        description:
                "Apoie o Geração Zine no Apoia.se e ajude a manter a plataforma independente, gratuita e em evolução.",
};

const BENEFICIOS = [
        {
                titulo: "Mantém a plataforma no ar",
                texto: "Hospedagem, banco de dados, domínio e ferramentas de deploy.",
        },
        {
                titulo: "Financia novas ferramentas",
                texto: "Correções, acessibilidade e recursos pedidos pela comunidade.",
        },
        {
                titulo: "Fortalece a cena independente",
                texto: "Zines gratuitos, sem anúncios e sem paywall.",
        },
] as const;

export default function SupportPage() {
        return (
                <main className="min-h-[var(--altura-conteudo)] bg-[var(--background)] text-[var(--foreground)]">
                        <section className="mx-auto max-w-5xl px-6 py-16 md:py-20">
                                <div className="mx-auto mb-12 max-w-2xl text-center">
                                        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--accent-warm)]">
                                                Apoio independente
                                        </p>
                                        <h1 className="mb-5 text-4xl font-bold md:text-5xl">
                                                O zine é gratuito.{" "}
                                                <span className="text-[var(--accent-warm)]">
                                                        A continuidade é coletiva.
                                                </span>
                                        </h1>
                                        <p className="text-lg leading-relaxed text-[var(--muted)]">
                                                O Geração Zine existe para facilitar a publicação de zines no
                                                navegador, sem depender de grandes plataformas. Se ele faz sentido
                                                para você, apoie no Apoia.se.
                                        </p>
                                </div>

                                <section
                                        aria-labelledby="apoia-title"
                                        className="relative overflow-hidden rounded-3xl border border-zinc-300 bg-[var(--surface)] p-7 shadow-lg dark:border-zinc-700 md:p-10"
                                >
                                        <div
                                                aria-hidden
                                                className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[var(--orange)]/25 blur-3xl"
                                        />
                                        <div className="relative grid gap-8 md:grid-cols-[1.15fr_0.85fr] md:items-center">
                                                <div>
                                                        <span className="inline-flex rounded-full bg-[var(--orange)] px-3 py-1 text-xs font-semibold text-[var(--on-orange)]">
                                                                Apoio recorrente · Apoia.se
                                                        </span>
                                                        <h2
                                                                id="apoia-title"
                                                                className="mt-4 text-3xl font-bold leading-tight md:text-4xl"
                                                        >
                                                                Ajude o próximo capítulo do Geração Zine
                                                        </h2>
                                                        <p className="mt-4 max-w-xl text-base leading-relaxed text-[var(--muted)]">
                                                                Um apoio mensal dá previsibilidade para manter o projeto
                                                                no ar e melhorar a ferramenta com calma. Você escolhe o
                                                                valor, participa da comunidade e pode alterar ou cancelar
                                                                quando quiser.
                                                        </p>

                                                        <a
                                                                href={APOIO.apoiaSe.url}
                                                                target="_blank"
                                                                rel="noreferrer"
                                                                className="mt-7 inline-flex w-full items-center justify-center rounded-full bg-[var(--purple-dark)] px-6 py-3.5 text-sm font-semibold text-white transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--purple-dark)] sm:w-auto"
                                                        >
                                                                Apoiar no Apoia.se
                                                        </a>
                                                        <p className="mt-3 text-xs text-[var(--muted)]">
                                                                Apoio mensal, sem fidelidade. O valor é definido por você.
                                                        </p>

                                                        {APOIO.apoiaSe.emCriacao ? (
                                                                <p className="mt-5 rounded-lg bg-[var(--background)] px-3 py-2 text-xs leading-relaxed text-[var(--muted)]">
                                                                        O perfil no Apoia.se está em criação. O endereço já
                                                                        está reservado; se o link ainda não abrir, volte em
                                                                        breve.
                                                                </p>
                                                        ) : null}
                                                </div>

                                                <aside className="rounded-2xl border border-zinc-200 bg-[var(--background)] p-6 dark:border-zinc-700">
                                                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">
                                                                Seu apoio mantém
                                                        </p>
                                                        <ul className="mt-4 space-y-4">
                                                                {BENEFICIOS.map((beneficio) => (
                                                                        <li key={beneficio.titulo}>
                                                                                <p className="font-semibold">
                                                                                        {beneficio.titulo}
                                                                                </p>
                                                                                <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">
                                                                                        {beneficio.texto}
                                                                                </p>
                                                                        </li>
                                                                ))}
                                                        </ul>
                                                        <p className="mt-6 border-t border-zinc-200 pt-4 text-xs leading-relaxed text-[var(--muted)] dark:border-zinc-700">
                                                                O Apoia.se é uma plataforma brasileira de financiamento
                                                                coletivo contínuo. O Geração Zine não acrescenta taxa ao
                                                                seu apoio.
                                                        </p>
                                                </aside>
                                        </div>
                                </section>

                                <section
                                        aria-labelledby="transparencia-title"
                                        className="mt-8 rounded-2xl border border-zinc-300 bg-[var(--surface)] p-7 text-left shadow-lg dark:border-zinc-700 md:p-9"
                                >
                                        <h2 id="transparencia-title" className="text-2xl font-bold">
                                                Transparência de custos
                                        </h2>
                                        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--muted)]">
                                                O apoio é voluntário e não vira participação societária nem influência
                                                sobre o conteúdo dos usuários. Esta é a destinação combinada hoje:
                                        </p>

                                        <div className="mt-7 grid gap-8 md:grid-cols-2">
                                                <div>
                                                        <h3 className="text-sm font-semibold uppercase tracking-wide text-[var(--foreground)]">
                                                                Para onde vai o apoio
                                                        </h3>
                                                        <ul className="mt-3 space-y-2 text-sm leading-relaxed text-[var(--muted)]">
                                                                <li>Hospedagem da aplicação e banco de dados.</li>
                                                                <li>Domínio, TLS e ferramentas de deploy.</li>
                                                                <li>Manutenção, correções e novas funcionalidades.</li>
                                                                <li>Documentação e suporte à comunidade.</li>
                                                        </ul>
                                                </div>

                                                <div>
                                                        <h3 className="text-sm font-semibold uppercase tracking-wide text-[var(--foreground)]">
                                                                Taxas do canal
                                                        </h3>
                                                        <dl className="mt-3 space-y-3 text-sm leading-relaxed text-[var(--muted)]">
                                                                <div>
                                                                        <dt className="font-semibold text-[var(--foreground)]">
                                                                                Apoia.se
                                                                        </dt>
                                                                        <dd>
                                                                                Na modalidade contínua, a Apoia.se desconta
                                                                                13% do valor arrecadado (5% de operação
                                                                                financeira e 8% de manutenção) e repassa 87%.
                                                                                O Geração Zine não acrescenta taxa. Confirme o
                                                                                percentual no checkout antes de apoiar.
                                                                        </dd>
                                                                </div>
                                                                <div>
                                                                        <dt className="font-semibold text-[var(--foreground)]">
                                                                                Campanhas futuras
                                                                        </dt>
                                                                        <dd>
                                                                                Catarse ou Benfeitoria informam taxa, meta e
                                                                                prazo antes do apoio. Campanhas com meta e prazo
                                                                                serão avaliadas depois que o Apoia.se estiver no
                                                                                ar.
                                                                        </dd>
                                                                </div>
                                                        </dl>
                                                </div>
                                        </div>

                                        <p className="mt-6 text-xs leading-relaxed text-[var(--muted)]">
                                                Os valores fixos mensais ainda não estão publicados. Quando o primeiro
                                                ciclo de custos fechar, o resumo entra aqui. O compromisso é mostrar
                                                quanto o canal desconta e o que o projeto não financia.
                                        </p>
                                </section>

                                <p className="mt-8 text-center text-sm text-[var(--muted)]">
                                        Ao usar o Geração Zine, você concorda com os{" "}
                                        <Link
                                                href="/termos"
                                                className="font-semibold text-[var(--accent)] underline-offset-2 hover:underline"
                                        >
                                                Termos de Uso
                                        </Link>{" "}
                                        e com a{" "}
                                        <Link
                                                href="/privacidade"
                                                className="font-semibold text-[var(--accent)] underline-offset-2 hover:underline"
                                        >
                                                Política de Privacidade
                                        </Link>
                                        .
                                </p>
                        </section>
                </main>
        );
}
