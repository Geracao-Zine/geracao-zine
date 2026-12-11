import Image from "next/image";
import Link from "next/link";
import logo from "@/assets/logo-geracao-zine-laranja.svg";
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

const botaoSecundario = `inline-flex items-center justify-center rounded-full border border-[var(--muted)] px-6 py-3 font-semibold text-[var(--foreground)] transition hover:bg-[var(--surface)] ${focoVisivel}`;

export default function HomePage() {
	return (
		<main className="min-h-[var(--altura-conteudo)] bg-[var(--background)] text-[var(--foreground)]">

			{/* HERO */}
			<section
				aria-labelledby="titulo-hero"
				className="max-w-6xl mx-auto px-6 pt-4 pb-8 md:pt-6 md:pb-10"
			>
				<div className="flex flex-col items-center gap-4 md:flex-row md:items-start md:gap-8">

					{/* LOGO */}
					<Image
						src={logo}
						alt="Geração Zine"
						width={678}
						height={876}
						className="drop-shadow-md h-auto shrink-0 w-[120px] sm:w-[145px] md:w-[170px]"
						priority
						unoptimized
					/>

					{/* TEXTO + AÇÕES */}
					<div className="text-center md:text-left md:flex-1">
						{/* Slogan do board de marca: linha curta de assinatura, em caixa
						    alta e letras espacadas. Nao e titulo, entao fica fora do `h1`. */}
						<p className="mb-2 text-xs sm:text-sm font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">
							Publique antes que passe
						</p>
						<h1
							id="titulo-hero"
							className="text-3xl sm:text-4xl font-bold leading-tight"
						>
							Crie seu próprio Zine.
							<span className="block mt-1 text-xl sm:text-2xl font-semibold text-[var(--accent)]">
								Salve e compartilhe seu Zine com nossa Biblioteca Virtual.
							</span>
						</h1>

						<p className="mt-3 text-sm md:text-base text-[var(--muted)] max-w-xl mx-auto md:mx-0">
							O Geração Zine é uma plataforma para criadores independentes
							transformarem pensamentos, arte e narrativas em publicações autorais.
						</p>

						<div className="mt-5 flex flex-col sm:flex-row gap-3 justify-center md:justify-start">
							<Link href="/Create" className={botaoPrimario}>
								Criar meu Zine
							</Link>
							<Link href="#biblioteca" className={botaoSecundario}>
								Explorar a biblioteca
							</Link>
						</div>
					</div>

					{/* ILUSTRAÇÃO: pilha de folhas coladas, só desktop largo */}
					<div
						aria-hidden="true"
						className="group relative hidden lg:block w-40 h-48 shrink-0 mt-1"
					>
						<div className="absolute inset-0 rounded-sm bg-[var(--purple)] -rotate-[8deg] shadow-md motion-safe:transition-transform motion-safe:duration-300 group-hover:-rotate-[12deg]" />
						<div className="absolute inset-0 rounded-sm bg-[var(--accent)] rotate-[5deg] shadow-md motion-safe:transition-transform motion-safe:duration-300 group-hover:rotate-[9deg]" />

						<div className="absolute inset-0 rounded-sm border border-[var(--muted)] bg-[var(--surface)] -rotate-[2deg] shadow-lg p-4 flex flex-col gap-2 motion-safe:transition-transform motion-safe:duration-300 group-hover:rotate-0">
							<span className="text-lg font-bold leading-none text-[var(--foreground)]">
								ZINE
							</span>
							<span className="mt-2 h-2 w-full rounded-sm bg-[var(--muted)] opacity-40" />
							<span className="h-2 w-4/5 rounded-sm bg-[var(--muted)] opacity-40" />
							<span className="h-2 w-3/5 rounded-sm bg-[var(--muted)] opacity-40" />
							<span className="mt-auto h-12 w-full rounded-sm bg-[var(--purple)] opacity-60" />
						</div>

						{/* fita adesiva */}
						<span className="absolute -top-2 left-1/2 h-4 w-12 -translate-x-1/2 -rotate-[4deg] bg-white/60" />
					</div>

				</div>
			</section>

			{/* CONCEITO */}
			<section
				aria-labelledby="titulo-conceito"
				className="bg-[var(--surface)] py-8 md:py-10"
			>
				<div className="max-w-6xl mx-auto px-6 flex flex-col gap-3 text-center md:flex-row md:items-center md:gap-10 md:text-left">

					<h2
						id="titulo-conceito"
						className="text-2xl md:text-3xl font-bold text-[var(--muted)] md:whitespace-nowrap"
					>
						O que é um Zine?
					</h2>

					<p className="max-w-3xl text-sm md:text-base leading-relaxed text-[var(--muted)] md:border-l-4 md:border-[var(--purple)] md:pl-8">
						Zines são publicações independentes, criadas fora dos meios tradicionais.
						São espaços de expressão livre — onde ideias, arte, cultura e opinião
						ganham forma sem filtros ou intermediários.
					</p>

				</div>
			</section>

			{/* COMO FUNCIONA */}
			<section
				aria-labelledby="titulo-passos"
				className="py-14 md:py-16"
			>
				<div className="max-w-6xl mx-auto px-6">

					<div className="text-center mb-10 md:mb-12">
						<h2
							id="titulo-passos"
							className="text-3xl md:text-4xl font-bold mb-3"
						>
							Simples. Direto. Autoral.
						</h2>
						<p className="text-[var(--muted)]">
							Em poucos passos você publica sua própria edição.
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

			{/* CTA FINAL */}
			<section
				aria-labelledby="titulo-cta"
				className="bg-[var(--purple-dark)] py-14 md:py-16 text-white text-center dark:bg-[var(--orange)] dark:text-[var(--on-orange)]"
			>
				<div className="max-w-4xl mx-auto px-6">

					<h2
						id="titulo-cta"
						className="text-3xl md:text-4xl font-bold mb-4"
					>
						Sua voz merece ser publicada.
					</h2>

					<p className="text-lg mb-8 text-purple-100 dark:text-[var(--on-orange)]/80">
						Comece agora e transforme sua ideia em uma edição independente.
					</p>

					<Link
						href="/Create"
						className="inline-flex items-center justify-center rounded-full bg-white px-10 py-4 font-semibold text-[var(--purple-dark)] transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white dark:bg-[var(--background)] dark:text-[var(--foreground)] dark:focus-visible:outline-[var(--on-orange)]"
					>
						Criar meu primeiro Zine
					</Link>

				</div>
			</section>

			{/* BIBLIOTECA: a lista publica e as abas da conta fecham a home. */}
			<div id="biblioteca" className="scroll-mt-6">
				<BibliotecaDaHome />
			</div>

		</main>
	);
}