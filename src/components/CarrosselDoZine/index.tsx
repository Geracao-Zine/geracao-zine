"use client";

import type { JSX, KeyboardEvent as ReactKeyboardEvent, ReactNode } from "react";
import { useCallback, useState } from "react";
import { HiChevronLeft, HiChevronRight } from "react-icons/hi2";

type Props = {
	/** Rotulo do carrossel para leitores de tela. */
	label: string;
	/** Nome de cada pagina, na ordem: vira o rotulo dos pontos e do anuncio. */
	pages: string[];
	children: ReactNode[];
};

/**
 * Carrossel de paginas do zine.
 *
 * A capa e a primeira pagina, no mesmo palco das poesias: no detalhe ela
 * aparecia num cartao roxo menor, acima de uma grade de paginas brancas, e a
 * leitura quebrava em dois ritmos. Aqui toda pagina ocupa o mesmo palco e a
 * troca e o unico movimento.
 *
 * O track anda por `translateX` em vez de cada pagina se esconder: o
 * deslocamento e o que da a sensacao de folhear, e o navegador anima uma
 * propriedade so. `motion-reduce:transition-none` desliga a animacao para quem
 * pediu menos movimento no sistema.
 */
export default function CarrosselDoZine({ label, pages, children }: Props): JSX.Element {
	const [pedido, setPedido] = useState(0);
	const total = children.length;

	// O indice pode passar do fim quando o zine encolhe (pagina apagada no
	// editor e o detalhe recarregado com menos poesias).
	const indice = Math.min(pedido, Math.max(0, total - 1));

	const irPara = useCallback(
		(destino: number): void => {
			setPedido(Math.max(0, Math.min(total - 1, destino)));
		},
		[total]
	);

	const aoTeclar = (evento: ReactKeyboardEvent<HTMLDivElement>): void => {
		const teclas: Record<string, number> = {
			ArrowRight: indice + 1,
			ArrowLeft: indice - 1,
			Home: 0,
			End: total - 1,
		};

		if (!(evento.key in teclas)) {
			return;
		}

		evento.preventDefault();
		irPara(teclas[evento.key]);
	};

	if (total === 0) {
		return <p className="text-center text-[var(--muted)]">Este zine ainda nao tem paginas.</p>;
	}

	const rotuloAtual = pages[indice] ?? `Pagina ${indice + 1}`;

	return (
		<div className="space-y-4">
			<div
				role="group"
				aria-roledescription="carrossel"
				aria-label={label}
				tabIndex={0}
				onKeyDown={aoTeclar}
				className="rounded-2xl outline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--purple-dark)]"
				data-testid="carrossel-zine"
			>
				{/* O palco recorta o que passa da largura; sem `overflow-hidden` as
				    paginas vizinhas apareceriam ao lado durante a troca. */}
				<div className="overflow-hidden rounded-2xl">
					<div
						className="flex items-start transition-transform duration-300 ease-out motion-reduce:transition-none"
						style={{ transform: `translateX(-${indice * 100}%)` }}
						data-testid="carrossel-track"
					>
						{children.map((pagina, posicao) => (
							<div
								key={posicao}
								// A pagina A4 e mais alta que a tela; sem teto o leitor rolaria
								// dentro de cada pagina e folhear deixaria de ser um gesto so.
								className="flex w-full shrink-0 justify-center [&>svg]:max-h-[75vh] [&>svg]:w-auto"
								// Fora da tela a pagina fica no DOM para o track nao recalcular
								// largura, mas nao pode receber foco nem ser lida.
								aria-hidden={posicao !== indice}
								inert={posicao !== indice}
								data-testid="carrossel-pagina"
							>
								{pagina}
							</div>
						))}
					</div>
				</div>
			</div>

			<div className="flex items-center justify-center gap-4">
				<button
					type="button"
					onClick={() => irPara(indice - 1)}
					disabled={indice === 0}
					aria-label="Pagina anterior"
					className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-zinc-400 text-[var(--foreground)] transition hover:border-[var(--purple)] disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-600"
					data-testid="carrossel-anterior"
				>
					<HiChevronLeft aria-hidden className="h-5 w-5" />
				</button>

				{/* Anunciado a cada troca: quem usa leitor de tela ouve onde esta. */}
				<p className="min-w-40 text-center text-sm text-[var(--muted)]" aria-live="polite">
					{rotuloAtual}
				</p>

				<button
					type="button"
					onClick={() => irPara(indice + 1)}
					disabled={indice === total - 1}
					aria-label="Proxima pagina"
					className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-zinc-400 text-[var(--foreground)] transition hover:border-[var(--purple)] disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-600"
					data-testid="carrossel-proxima"
				>
					<HiChevronRight aria-hidden className="h-5 w-5" />
				</button>
			</div>

			{/* Pontos: mostram o tamanho do zine e dao um alvo direto por pagina. */}
			<div className="flex flex-wrap items-center justify-center gap-2">
				{pages.map((nome, posicao) => (
					<button
						key={posicao}
						type="button"
						onClick={() => irPara(posicao)}
						aria-label={nome}
						aria-current={posicao === indice ? "true" : undefined}
						className={
							posicao === indice
								? "h-2.5 w-6 cursor-pointer rounded-full bg-[var(--purple-dark)] transition-all"
								: "h-2.5 w-2.5 cursor-pointer rounded-full bg-zinc-400 transition-all hover:bg-[var(--purple)] dark:bg-zinc-600"
						}
						data-testid="carrossel-ponto"
					/>
				))}
			</div>
		</div>
	);
}
