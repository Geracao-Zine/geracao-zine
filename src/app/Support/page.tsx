import type { Metadata } from "next";
import Link from "next/link";
import { APOIO } from "@/lib/apoio";

export const metadata: Metadata = {
        title: "Apoie · Geração Zine",
        description:
                "Apoie o Geração Zine no Apoia.se. A campanha contínua mantém a infraestrutura, o armazenamento de imagens e as próximas melhorias da plataforma.",
};

const BENEFICIOS = [
        {
                titulo: "Infraestrutura independente",
                texto: "VPS dedicada, domínio, TLS e armazenamento de imagens no Cloudflare R2.",
        },
        {
                titulo: "Imagens e melhorias",
                texto: "Storage sem cobrança de egress e espaço para corrigir e evoluir a ferramenta.",
        },
        {
                titulo: "Cena independente",
                texto: "Zines gratuitos, sem anúncios e sem paywall.",
        },
] as const;

const METAS = [
        {
                rotulo: "Primeira meta",
                titulo: "Manter no ar",
                valor: "R$ 180",
                descricao:
                        "VPS dedicada, domínio, Cloudflare R2 e uma reserva técnica para não interromper o projeto.",
        },
        {
                rotulo: "Meta de evolução",
                titulo: "Evoluir",
                valor: "R$ 600",
                descricao:
                        "Infraestrutura mais uma bolsa parcial de desenvolvimento para corrigir, documentar e entregar novas funcionalidades.",
        },
] as const;

const RECOMPENSAS = [
        {
                valor: "R$ 5",
                titulo: "Apoiador",
                descricao: "Nome na lista de apoiadores e agradecimento público.",
        },
        {
                valor: "R$ 15",
                titulo: "Bastidores",
                descricao: "Atualizações mensais e acesso antecipado às novidades.",
        },
        {
                valor: "R$ 30",
                titulo: "Voz ativa",
                descricao: "Enquete para escolher a próxima funcionalidade, além dos bastidores.",
        },
        {
                valor: "R$ 50",
                titulo: "Padrinho de uma melhoria",
                descricao: "Seu nome na nota de lançamento da funcionalidade que ajudou a financiar.",
        },
] as const;

const CUSTOS = [
        { item: "VPS/Coolify atual", valor: "R$ 30,39/mês" },
        { item: "Domínio e TLS", valor: "R$ 5,92/mês (média anual)" },
        { item: "Imagens no Cloudflare R2", valor: "~R$ 15/mês" },
] as const;

export default function SupportPage() {
        return (
                <main className="min-h-[var(--altura-conteudo)] bg-[var(--background)] text-[var(--foreground)]">
                        <section className="mx-auto max-w-5xl px-6 py-16 md:py-20">
                                <div className="mx-auto mb-12 max-w-3xl text-center">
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
                                                O Geração Zine está em fase de lançamento, feito com recursos
                                                próprios do idealizador e desenvolvedor. A campanha contínua no
                                                Apoia.se mantém a infraestrutura e financia as próximas melhorias.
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
                                                                Hoje o projeto roda em uma VPS provisória compartilhada.
                                                                Com um apoio mensal, migramos para uma VPS dedicada,
                                                                colocamos as imagens no Cloudflare R2 e seguimos
                                                                corrigindo e evoluindo a ferramenta.
                                                        </p>
                                                        <p className="mt-3 max-w-xl text-sm leading-relaxed text-[var(--muted)]">
                                                                Você escolhe o valor, acompanha os bastidores e pode
                                                                alterar ou cancelar quando quiser.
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
                                                                        O perfil e a campanha no Apoia.se estão em criação.
                                                                        O endereço já está reservado; se o link ainda não
                                                                        abrir, volte em breve.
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
                                                </aside>
                                        </div>
                                </section>

                                <section aria-labelledby="metas-title" className="mt-8">
                                        <div className="max-w-2xl">
                                                <h2 id="metas-title" className="text-2xl font-bold md:text-3xl">
                                                        Metas da campanha
                                                </h2>
                                                <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                                                        Duas metas progressivas. A primeira mantém o projeto vivo; a
                                                        segunda abre espaço para desenvolvimento contínuo. Os valores
                                                        são brutos; a Apoia.se desconta 13% no repasse.
                                                </p>
                                        </div>

                                        <div className="mt-6 grid gap-4 md:grid-cols-2">
                                                {METAS.map((meta) => (
                                                        <article
                                                                key={meta.titulo}
                                                                className="rounded-2xl border border-zinc-300 bg-[var(--surface)] p-6 shadow-sm dark:border-zinc-700"
                                                        >
                                                                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">
                                                                        {meta.rotulo}
                                                                </p>
                                                                <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2">
                                                                        <h3 className="text-xl font-bold">{meta.titulo}</h3>
                                                                        <p className="text-2xl font-bold">{meta.valor}</p>
                                                                </div>
                                                                <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
                                                                        {meta.descricao}
                                                                </p>
                                                        </article>
                                                ))}
                                        </div>
                                </section>

                                <section aria-labelledby="recompensas-title" className="mt-10">
                                        <div className="max-w-2xl">
                                                <h2
                                                        id="recompensas-title"
                                                        className="text-2xl font-bold md:text-3xl"
                                                >
                                                        Recompensas
                                                </h2>
                                                <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                                                        Recompensas digitais, sem logística e alinhadas ao que o projeto
                                                        já faz. As faixas entram no ar junto com a campanha.
                                                </p>
                                        </div>

                                        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                                                {RECOMPENSAS.map((recompensa) => (
                                                        <article
                                                                key={recompensa.valor}
                                                                className="flex flex-col rounded-2xl border border-zinc-300 bg-[var(--surface)] p-5 shadow-sm dark:border-zinc-700"
                                                        >
                                                                <p className="text-lg font-bold text-[var(--accent)]">
                                                                        {recompensa.valor}
                                                                </p>
                                                                <h3 className="mt-2 font-semibold">{recompensa.titulo}</h3>
                                                                <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                                                                        {recompensa.descricao}
                                                                </p>
                                                        </article>
                                                ))}
                                        </div>
                                </section>

                                <section
                                        aria-labelledby="transparencia-title"
                                        className="mt-10 rounded-2xl border border-zinc-300 bg-[var(--surface)] p-7 text-left shadow-lg dark:border-zinc-700 md:p-9"
                                >
                                        <h2 id="transparencia-title" className="text-2xl font-bold">
                                                Custos e transparência
                                        </h2>
                                        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--muted)]">
                                                O apoio é voluntário e não vira participação societária nem influência
                                                sobre o conteúdo dos usuários. Esta é a destinação combinada hoje:
                                        </p>

                                        <div className="mt-7 grid gap-8 md:grid-cols-2">
                                                <div>
                                                        <h3 className="text-sm font-semibold uppercase tracking-wide text-[var(--foreground)]">
                                                                Custos mensais conhecidos
                                                        </h3>
                                                        <dl className="mt-3 space-y-3 text-sm leading-relaxed text-[var(--muted)]">
                                                                {CUSTOS.map((custo) => (
                                                                        <div
                                                                                key={custo.item}
                                                                                className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"
                                                                        >
                                                                                <dt>{custo.item}</dt>
                                                                                <dd className="font-semibold text-[var(--foreground)]">
                                                                                        {custo.valor}
                                                                                </dd>
                                                                        </div>
                                                                ))}
                                                        </dl>
                                                        <p className="mt-4 text-xs leading-relaxed text-[var(--muted)]">
                                                                A VPS dedicada ainda será cotada; a diferença fica na reserva
                                                                da primeira meta. O Cloudflare R2 substitui o Google Cloud
                                                                Storage e não cobra egress.
                                                        </p>
                                                </div>

                                                <div>
                                                        <h3 className="text-sm font-semibold uppercase tracking-wide text-[var(--foreground)]">
                                                                Taxas e próximos passos
                                                        </h3>
                                                        <dl className="mt-3 space-y-3 text-sm leading-relaxed text-[var(--muted)]">
                                                                <div>
                                                                        <dt className="font-semibold text-[var(--foreground)]">
                                                                                Apoia.se
                                                                        </dt>
                                                                        <dd>
                                                                                Na modalidade contínua, a Apoia.se desconta 13% do
                                                                                valor arrecadado (5% de operação financeira e 8% de
                                                                                manutenção) e repassa 87%. O Geração Zine não
                                                                                acrescenta taxa. Confirme o percentual no checkout
                                                                                antes de apoiar.
                                                                        </dd>
                                                                </div>
                                                                <div>
                                                                        <dt className="font-semibold text-[var(--foreground)]">
                                                                                Campanhas futuras
                                                                        </dt>
                                                                        <dd>
                                                                                Rebranding, registro de marca e auditoria de
                                                                                segurança entram em uma campanha pontual separada,
                                                                                com meta e prazo, depois que o Apoia.se estiver no
                                                                                ar.
                                                                        </dd>
                                                                </div>
                                                        </dl>
                                                </div>
                                        </div>
                                </section>

                                <section aria-labelledby="independente-title" className="mt-10">
                                        <h2 id="independente-title" className="text-2xl font-bold md:text-3xl">
                                                Por que fora das grandes plataformas
                                        </h2>
                                        <div className="mt-5 grid gap-4 md:grid-cols-3">
                                                <article className="rounded-2xl border border-zinc-300 bg-[var(--surface)] p-5 dark:border-zinc-700">
                                                        <h3 className="font-semibold">Controle do autor</h3>
                                                        <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                                                                O layout, o PDF e a decisão de publicar continuam com quem
                                                                fez o zine.
                                                        </p>
                                                </article>
                                                <article className="rounded-2xl border border-zinc-300 bg-[var(--surface)] p-5 dark:border-zinc-700">
                                                        <h3 className="font-semibold">Vitrine sem algoritmo</h3>
                                                        <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                                                                A biblioteca virtual dá visibilidade sem depender de feed,
                                                                anúncio ou conta em rede social.
                                                        </p>
                                                </article>
                                                <article className="rounded-2xl border border-zinc-300 bg-[var(--surface)] p-5 dark:border-zinc-700">
                                                        <h3 className="font-semibold">Acesso gratuito</h3>
                                                        <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                                                                Sem paywall, sem anúncios e sem transformar a leitura de
                                                                zine em produto.
                                                        </p>
                                                </article>
                                        </div>
                                </section>

                                <p className="mt-10 text-center text-sm text-[var(--muted)]">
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
