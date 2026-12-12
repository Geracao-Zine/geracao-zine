"use client";

import type {
	JSX,
	KeyboardEvent as ReactKeyboardEvent,
	PointerEvent as ReactPointerEvent,
	ReactNode,
} from "react";
import { useCallback, useRef, useState } from "react";
import { HiChevronLeft, HiChevronRight } from "react-icons/hi2";
import {
	deslocamentoVisivel,
	intencaoHorizontal,
	LIMIAR_DE_INTENCAO,
	paginaAposArrasto,
} from "@/lib/zines/gestos";

type Props = {
	/** Rotulo do carrossel para leitores de tela. */
	label: string;
	/** Nome de cada pagina, na ordem: vira o rotulo dos pontos e do anuncio. */
	pages: string[];
	/** Acoes extras ao lado dos controles, como curtir e compartilhar. */
	acoes?: ReactNode;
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
 *
 * No celular o deslocamento tambem segue o dedo: arrastar para a esquerda
 * avanca, para a direita volta. A decisao fica em `lib/zines/gestos.ts`, para
 * ser testada sem navegador.
 */
export default function CarrosselDoZine({ label, pages, acoes, children }: Props): JSX.Element {
	const [pedido, setPedido] = useState(0);
	const [arrasto, setArrasto] = useState<number | null>(null);
	const inicio = useRef<{ x: number; y: number; horizontal: boolean } | null>(null);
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

	const aoApontar = (evento: ReactPointerEvent<HTMLDivElement>): void => {
		// O mouse segue com as setas: arrastar com o botao esquerdo selecionaria
		// texto, e nao e o gesto que o leitor espera no desktop.
		if (evento.pointerType === "mouse") {
			return;
		}

		inicio.current = { x: evento.clientX, y: evento.clientY, horizontal: false };
	};

	const aoArrastar = (evento: ReactPointerEvent<HTMLDivElement>): void => {
		const partida = inicio.current;

		if (!partida) {
			return;
		}

		const dx = evento.clientX - partida.x;
		const dy = evento.clientY - partida.y;

		// A direcao e decidida uma vez so: quem comecou rolando nao passa a
		// folhear no meio do movimento.
		if (!partida.horizontal) {
			if (Math.abs(dx) < LIMIAR_DE_INTENCAO && Math.abs(dy) < LIMIAR_DE_INTENCAO) {
				return;
			}

			if (!intencaoHorizontal(dx, dy)) {
				inicio.current = null;
				return;
			}

			partida.horizontal = true;
			// Sem a captura o navegador entrega o resto do gesto a rolagem, e o
			// `pointerup` chegaria fora do palco.
			evento.currentTarget.setPointerCapture(evento.pointerId);
		}

		setArrasto(deslocamentoVisivel(dx, indice, total));
	};

	const aoSoltar = (evento: ReactPointerEvent<HTMLDivElement>): void => {
		const partida = inicio.current;
		inicio.current = null;

		if (!partida?.horizontal) {
			setArrasto(null);
			return;
		}

		const dx = evento.clientX - partida.x;
		setArrasto(null);
		irPara(paginaAposArrasto(indice, total, dx));
	};

	const aoCancelar = (): void => {
		inicio.current = null;
		setArrasto(null);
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
				onPointerDown={aoApontar}
				onPointerMove={aoArrastar}
				onPointerUp={aoSoltar}
				onPointerCancel={aoCancelar}
				// `touch-pan-y` deixa a rolagem vertical com o navegador e reserva o
				// gesto horizontal para o carrossel.
				className="touch-pan-y rounded-2xl outline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--purple-dark)]"
				data-testid="carrossel-zine"
			>
				{/* O palco recorta o que passa da largura; sem `overflow-hidden` as
				    paginas vizinhas apareceriam ao lado durante a troca. */}
				<div className="overflow-hidden rounded-2xl">
					<div
						// Durante o arrasto a transicao sai: o papel precisa colar no dedo,
						// nao perseguir o ponto onde o dedo estava 300 ms atras.
						className={`flex items-start ease-out motion-reduce:transition-none ${
							arrasto === null ? "transition-transform duration-300" : "transition-none"
						}`}
						style={{ transform: `translateX(calc(-${indice * 100}% + ${arrasto ?? 0}px))` }}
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

			{/* Anunciado a cada troca: quem usa leitor de tela ouve onde esta. */}
			<p className="sr-only" aria-live="polite">
				{rotuloAtual}
			</p>

			{/* Acoes a esquerda, pontos no centro e setas a direita, na mesma fileira. */}
			<div
				className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2"
				data-testid="carrossel-controles"
			>
				<div className="flex items-center gap-2 justify-self-start" data-testid="carrossel-acoes">
					{acoes}
				</div>

				<div className="flex flex-wrap items-center justify-center gap-2 justify-self-center">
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

				<div className="flex items-center gap-2 justify-self-end">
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
			</div>
		</div>
	);
}
