import type { Metadata } from "next";
import Link from "next/link";
import BotaoCopiarPix from "@/components/BotaoCopiarPix";
import { APOIO } from "@/lib/apoio";

export const metadata: Metadata = {
	title: "Apoie · Geração Zine",
	description:
		"Apoie o Geração Zine via Pix ou Apoia.se. Veja para onde vai o apoio e quais taxas cada canal desconta.",
};

export default function SupportPage() {
	return (
		<main className="min-h-[var(--altura-conteudo)] bg-[var(--background)] text-[var(--foreground)]">
			<section className="mx-auto max-w-5xl px-6 py-16 md:py-20">
				<div className="mx-auto mb-12 max-w-2xl text-center">
					<p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--accent-warm)]">
						Apoio independente
					</p>
					<h1 className="mb-5 text-4xl font-bold md:text-5xl">
						Apoie o <span className="text-[var(--accent-warm)]">Geração Zine</span>
					</h1>
					<p className="text-lg leading-relaxed text-[var(--muted)]">
						Seu apoio mantém a plataforma independente, aberta e acessível para novos
						criadores. O Pix é o caminho mais rápido; o Apoia.se serve para quem prefere
						contribuir todo mês.
					</p>
				</div>

				<div className="grid gap-6 text-left md:grid-cols-2">
					<section
						aria-labelledby="pix-title"
						className="flex flex-col rounded-2xl border border-zinc-300 bg-[var(--surface)] p-7 shadow-lg dark:border-zinc-700"
					>
						<span className="mb-4 inline-flex w-fit rounded-full bg-[var(--purple-dark)] px-3 py-1 text-xs font-semibold text-white">
							Apoio imediato
						</span>
						<h2 id="pix-title" className="text-2xl font-bold">
							Pix
						</h2>
						<p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
							O valor cai direto na conta do mantenedor, sem taxa da plataforma.
							Confira o nome antes de confirmar a transferência.
						</p>

						<dl className="mt-5 divide-y divide-zinc-200 text-sm dark:divide-zinc-700">
							<div className="flex flex-col gap-1 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
								<dt className="text-[var(--muted)]">Chave Pix (CPF)</dt>
								<dd className="font-mono text-base font-semibold">
									{APOIO.pix.chaveFormatada}
								</dd>
							</div>
							<div className="flex flex-col gap-1 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
								<dt className="text-[var(--muted)]">Titular</dt>
								<dd className="font-medium">{APOIO.pix.titular}</dd>
							</div>
							<div className="flex flex-col gap-1 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
								<dt className="text-[var(--muted)]">Banco</dt>
								<dd className="font-medium">{APOIO.pix.banco}</dd>
							</div>
						</dl>

						<div className="mt-auto">
							<BotaoCopiarPix chave={APOIO.pix.chave} />
						</div>
					</section>

					<section
						aria-labelledby="apoia-title"
						className="flex flex-col rounded-2xl border border-zinc-300 bg-[var(--surface)] p-7 shadow-lg dark:border-zinc-700"
					>
						<span className="mb-4 inline-flex w-fit rounded-full bg-[var(--orange)] px-3 py-1 text-xs font-semibold text-[var(--on-orange)]">
							Apoio recorrente
						</span>
						<h2 id="apoia-title" className="text-2xl font-bold">
							Apoia.se
						</h2>
						<p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
							Uma contribuição mensal ajuda a planejar a manutenção e as próximas
							funcionalidades. A recorrência pode ser cancelada no painel do
							Apoia.se.
						</p>

						<a
							href={APOIO.apoiaSe.url}
							target="_blank"
							rel="noreferrer"
							className="mt-6 inline-flex w-full items-center justify-center rounded-full border border-[var(--purple-dark)] px-6 py-3 text-sm font-semibold text-[var(--purple-dark)] transition hover:bg-[var(--purple-dark)] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--purple-dark)] dark:border-[var(--accent)] dark:text-[var(--accent)] dark:hover:bg-[var(--accent)] dark:hover:text-[#0D0D0D]"
						>
							Apoiar no Apoia.se
						</a>

						{APOIO.apoiaSe.emCriacao ? (
							<p className="mt-4 rounded-lg bg-[var(--background)] px-3 py-2 text-xs leading-relaxed text-[var(--muted)]">
								O perfil no Apoia.se está em criação. Se o link ainda não abrir, use
								o Pix acima.
							</p>
						) : null}
					</section>
				</div>

				<section
					aria-labelledby="transparencia-title"
					className="mt-8 rounded-2xl border border-zinc-300 bg-[var(--surface)] p-7 text-left shadow-lg dark:border-zinc-700 md:p-9"
				>
					<h2 id="transparencia-title" className="text-2xl font-bold">
						Transparência de custos
					</h2>
					<p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--muted)]">
						O apoio é voluntário e não vira participação societária nem influência sobre
						o conteúdo dos usuários. Esta é a destinação combinada hoje:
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
								Taxas de cada canal
							</h3>
							<dl className="mt-3 space-y-3 text-sm leading-relaxed text-[var(--muted)]">
								<div>
									<dt className="font-semibold text-[var(--foreground)]">
										Pix
									</dt>
									<dd>
										0% de taxa do Geração Zine. O Banco do Brasil pode cobrar
										tarifa da conta receptora.
									</dd>
								</div>
								<div>
									<dt className="font-semibold text-[var(--foreground)]">
										Apoia.se
									</dt>
									<dd>
										Na modalidade contínua, a Apoia.se desconta 13% do valor
										arrecadado (5% de operação financeira e 8% de manutenção) e
										repassa 87%. O Geração Zine não acrescenta taxa. Confirme o
										percentual no checkout antes de apoiar.
									</dd>
								</div>
								<div>
									<dt className="font-semibold text-[var(--foreground)]">
										Campanhas futuras
									</dt>
									<dd>
										Catarse ou Benfeitoria informam taxa, meta e prazo antes do
										apoio. A campanha só começa depois do Pix e do Apoia.se.
									</dd>
								</div>
							</dl>
						</div>
					</div>

					<p className="mt-6 text-xs leading-relaxed text-[var(--muted)]">
						Os valores fixos mensais ainda não estão publicados. Quando o primeiro
						ciclo de custos fechar, o resumo entra aqui. O compromisso é mostrar quanto
						cada canal desconta e o que o projeto não financia.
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
