import Image from "next/image";
import Link from "next/link";
import logo from "@/assets/logo_transparente.png";
import BibliotecaDaHome from "@/components/BibliotecaDaHome";

const PASSOS = [
	{
		titulo: "Escolha um modelo",
		texto: "Comece com um template e personalize o visual.",
	},
	{
		titulo: "Edite e crie",
		texto: "Adicione textos. Dê vida às suas ideias.",
	},
	{
		titulo: "Publique e compartilhe",
		texto: "Disponibilize sua edição para a comunidade.",
	},
];

/* Estilos compartilhados dos botões (foco visível para teclado). */
const focoVisivel =
	"focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]";

const botaoPrimario = `inline-flex items-center justify-center rounded-full bg-[var(--purple)] px-6 py-3 font-semibold text-white transition hover:brightness-110 ${focoVisivel}`;

export default function HomePage() {
	return (
		<main className="min-h-[var(--altura-conteudo)] bg-[var(--background)] text-[var(--foreground)]">

			{/* HERO EDITORIAL: leitura primeiro, criacao no cartao laranja. */}
			<section
				aria-labelledby="titulo-hero"
				className="max-w-6xl mx-auto px-6 pt-8 pb-10 md:pt-12 md:pb-14"
			>
				<div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_22rem] md:items-start md:gap-12">

					<div className="max-w-2xl">
						<Image
							src={logo}
							alt="Geração Zine"
							width={112}
							height={84}
							className="h-auto w-[92px] sm:w-[112px] md:hidden"
							priority
						/>

						<p className="mt-6 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">
							Geração Zine
						</p>

						<h1
							id="titulo-hero"
							className="mt-2 text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl"
						>
							Descubra novas vozes.
						</h1>

						<p className="mt-4 text-xl font-semibold text-[var(--accent)] sm:text-2xl">
							Sua próxima leitura está aqui.
						</p>

						<p className="mt-4 max-w-xl text-sm text-[var(--muted)] md:text-base">
							Zines independentes para ler, salvar e compartilhar.
							Explore a biblioteca ou publique a sua própria edição.
						</p>

						<div className="mt-6">
							<Link href="#biblioteca" className={botaoPrimario}>
								Explorar a biblioteca
							</Link>
						</div>
					</div>

					<Link
						href="/Create"
						aria-label="Publique antes que passe. Criar meu Zine"
						className="group block rounded-3xl bg-[var(--orange)] p-6 text-[var(--on-orange)] shadow-lg transition hover:shadow-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--on-orange)] motion-safe:transition-transform motion-safe:duration-300 motion-safe:hover:-translate-y-1 md:mt-12 md:p-8"
					>
						<h2 className="text-2xl font-bold leading-tight md:text-3xl">
							Publique antes que passe.
						</h2>

						<span className="mt-6 inline-flex items-center gap-2 rounded-full bg-[var(--background)] px-5 py-3 text-sm font-semibold text-[var(--foreground)] transition group-hover:gap-3">
							Criar meu Zine <span aria-hidden="true">→</span>
						</span>
					</Link>

				</div>
			</section>

			{/* BIBLIOTECA: a leitura vem antes da apresentacao institucional. */}
			<BibliotecaDaHome />

			{/* COMO FUNCIONA: caminho de criacao para quem chegou pela leitura. */}
			<section
				aria-labelledby="titulo-passos"
				className="py-14 md:py-16"
			>
				<div className="max-w-6xl mx-auto px-6">

					<div className="text-center mb-10 md:mb-12">
						<p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">
							Crie o seu
						</p>
						<h2
							id="titulo-passos"
							className="text-3xl md:text-4xl font-bold mb-3"
						>
							Quer publicar?
						</h2>
						<p className="text-[var(--muted)]">
							Três passos para colocar sua edição no mundo.
						</p>
					</div>

					<ol className="relative grid gap-10 md:grid-cols-3 md:gap-12 text-center">

						{/* linha tracejada, como dobra de papel, ligando os passos */}
						<span
							aria-hidden="true"
							className="hidden md:block absolute top-7 left-[16.6%] right-[16.6%] border-t-2 border-dashed border-[var(--muted)] opacity-40"
						/>

						{PASSOS.map((passo, i) => (
							<li key={passo.titulo} className="relative">
								<div
									aria-hidden="true"
									className="relative z-10 w-14 h-14 mx-auto mb-5 rounded-full bg-[var(--purple)] text-white flex items-center justify-center font-bold text-lg ring-8 ring-[var(--background)]"
								>
									{i + 1}
								</div>
								<h3 className="font-semibold text-lg mb-2">{passo.titulo}</h3>
								<p className="text-[var(--muted)] text-sm max-w-xs mx-auto">
									{passo.texto}
								</p>
							</li>
						))}

					</ol>

				</div>
			</section>

		</main>
	);
}
