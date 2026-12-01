"use client";

import { useEffect, useState, type JSX } from "react";

type Estado = "inicial" | "copiado" | "erro";

function copiarComSelecao(texto: string): boolean {
	const area = document.createElement("textarea");
	area.value = texto;
	area.setAttribute("readonly", "");
	area.style.position = "fixed";
	area.style.opacity = "0";
	document.body.appendChild(area);
	area.select();

	try {
		return document.execCommand("copy");
	} finally {
		document.body.removeChild(area);
	}
}

/** Copia a chave Pix sem expor um campo de formulario na pagina. */
export default function BotaoCopiarPix({ chave }: { chave: string }): JSX.Element {
	const [estado, setEstado] = useState<Estado>("inicial");

	useEffect(() => {
		if (estado === "inicial") {
			return;
		}

		const timer = setTimeout(() => setEstado("inicial"), 2500);

		return () => clearTimeout(timer);
	}, [estado]);

	async function copiar(): Promise<void> {
		let timer: ReturnType<typeof setTimeout> | undefined;

		try {
			// Em alguns navegadores a permissao de clipboard fica pendente; sem
			// prazo, o botao nunca daria retorno e o fallback nao rodaria.
			await Promise.race([
				navigator.clipboard.writeText(chave),
				new Promise<never>((_, reject) => {
					timer = setTimeout(() => reject(new Error("clipboard_timeout")), 800);
				}),
			]);
			setEstado("copiado");
		} catch {
			let copiou = false;

			try {
				copiou = copiarComSelecao(chave);
			} catch {
				copiou = false;
			}

			setEstado(copiou ? "copiado" : "erro");
		} finally {
			if (timer) {
				clearTimeout(timer);
			}
		}
	}

	return (
		<div>
			<button
				type="button"
				onClick={() => void copiar()}
				className="mt-5 inline-flex w-full items-center justify-center rounded-full bg-[var(--purple-dark)] px-6 py-3 text-sm font-semibold text-white transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--purple-dark)]"
			>
				{estado === "copiado" ? "Chave copiada" : "Copiar chave Pix"}
			</button>
			<span role="status" aria-live="polite" className="mt-2 block text-center text-xs text-[var(--muted)]">
				{estado === "copiado"
					? "Chave Pix copiada para a área de transferência."
					: estado === "erro"
						? "Não foi possível copiar. Selecione a chave acima."
						: ""}
			</span>
		</div>
	);
}
